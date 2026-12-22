import { useCallback, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { ImagePlus, Loader2, Sparkles, Wand2, X } from 'lucide-react';
import { Badge, Button, Card, Textarea } from '@/components/ui';
import { showBrandStyleToast } from './toast';
import { tr, useUiText } from '@/i18n/uiText';
import {
  completeBrandStyleScenarioAgent,
  createBrandStyleConversation,
  deleteBrandStyleConversation,
  resolveBrandStyleAssetUrl,
  sendBrandStyleMessage,
} from './api';
import { BrandStyleStudioControls } from './BrandStyleStudioControls';
import {
  BrandStyleStudioMessageList,
  BrandStyleStudioPreviewModal,
  BrandStyleStudioSidebar,
  readFileAsSelectionAsset,
} from './BrandStyleStudioSidebar';
import type {
  BrandStyleConversation,
  BrandStyleGeneratedResult,
  BrandStyleSelectionAsset,
  BrandStyleStoredConfig,
} from './types';

interface BrandStyleStudioViewProps {
  config: BrandStyleStoredConfig;
  conversations: BrandStyleConversation[];
  onConversationsChange: (next: BrandStyleConversation[]) => void;
}

export function BrandStyleStudioView({
  config,
  conversations,
  onConversationsChange,
}: BrandStyleStudioViewProps) {
  useUiText();

  const enabledImageModels = useMemo(
    () => config.models.filter((m) => m.enabled && (m.purpose || 'image') === 'image'),
    [config.models],
  );
  const enabledAgents = useMemo(() => config.agents.filter((a) => a.enabled), [config.agents]);
  const enabledMaterials = useMemo(() => config.materials.filter((m) => m.enabled), [config.materials]);
  const enabledPalettes = useMemo(() => config.colorPalettes.filter((p) => p.enabled), [config.colorPalettes]);
  const enabledShapes = useMemo(() => config.shapeArchitectures.filter((s) => s.enabled), [config.shapeArchitectures]);
  const enabledScenarios = useMemo(() => config.operationScenarios.filter((s) => s.enabled), [config.operationScenarios]);
  const enabledSkills = useMemo(() => config.scenarioAgents.filter((s) => s.enabled), [config.scenarioAgents]);

  const [activeConvId, setActiveConvId] = useState<string>(() => conversations[0]?.id || '');
  const [convSearch, setConvSearch] = useState('');
  const [modelId, setModelId] = useState<string>(() => enabledImageModels[0]?.id || 'nano-banana-pro');
  const [agentId, setAgentId] = useState<string>(() => enabledAgents[0]?.id || '');
  const [selectedMaterialIds, setSelectedMaterialIds] = useState<string[]>([]);
  const [materialSearch, setMaterialSearch] = useState('');
  const [colorPaletteId, setColorPaletteId] = useState<string>('');
  const [shapeArchitectureId, setShapeArchitectureId] = useState<string>('');
  const [operationScenarioId, setOperationScenarioId] = useState<string>('');
  const [aspectRatio, setAspectRatio] = useState<string>('1:1');
  const [resolution, setResolution] = useState<'1k' | '2k' | '4k'>('1k');
  const [batchSize, setBatchSize] = useState<number>(2);
  const [promptInput, setPromptInput] = useState<string>('');
  const [attachments, setAttachments] = useState<BrandStyleSelectionAsset[]>([]);
  const [sending, setSending] = useState<boolean>(false);
  const [completingSkill, setCompletingSkill] = useState<boolean>(false);
  const [previewResult, setPreviewResult] = useState<BrandStyleGeneratedResult | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConvId) || null,
    [conversations, activeConvId],
  );

  const filteredConversations = useMemo(() => {
    const q = convSearch.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((c) => (c.title || '').toLowerCase().includes(q));
  }, [conversations, convSearch]);

  const filteredMaterials = useMemo(() => {
    const q = materialSearch.trim().toLowerCase();
    if (!q) return enabledMaterials;
    return enabledMaterials.filter(
      (m) => m.name.toLowerCase().includes(q) || (m.description || '').toLowerCase().includes(q),
    );
  }, [enabledMaterials, materialSearch]);

  const selectedPalette = useMemo(
    () => enabledPalettes.find((p) => p.id === colorPaletteId),
    [enabledPalettes, colorPaletteId],
  );

  const handleNewConversation = useCallback(async () => {
    try {
      const created = await createBrandStyleConversation({ title: '新对话', modelId, agentId });
      onConversationsChange([created, ...conversations]);
      setActiveConvId(created.id);
    } catch (err) {
      showBrandStyleToast('error', err instanceof Error ? err.message : '新建会话失败');
    }
  }, [modelId, agentId, conversations, onConversationsChange]);

  const handleDeleteConversation = useCallback(
    async (id: string) => {
      try {
        await deleteBrandStyleConversation(id);
        const next = conversations.filter((c) => c.id !== id);
        onConversationsChange(next);
        if (activeConvId === id) setActiveConvId(next[0]?.id || '');
      } catch (err) {
        showBrandStyleToast('error', err instanceof Error ? err.message : '删除会话失败');
      }
    },
    [conversations, activeConvId, onConversationsChange],
  );

  const handleFilesSelected = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const fileList = e.target.files ? Array.from(e.target.files) : [];
      e.target.value = '';
      if (!fileList.length) return;
      const remaining = Math.max(0, 4 - attachments.length);
      if (remaining === 0) {
        showBrandStyleToast('error', '最多只能添加 4 张参考图');
        return;
      }
      try {
        const loaded = await Promise.all(
          fileList.slice(0, remaining).map((file, idx) => readFileAsSelectionAsset(file, attachments.length + idx)),
        );
        setAttachments((prev) =>
          [...prev, ...loaded].map((item, i) => ({ ...item, referenceLabel: `图${i + 1}` })),
        );
      } catch (err) {
        showBrandStyleToast('error', err instanceof Error ? err.message : '读取参考图失败');
      }
    },
    [attachments.length],
  );

  const handleRemoveAttachment = useCallback((id: string) => {
    setAttachments((prev) =>
      prev.filter((a) => a.id !== id).map((item, idx) => ({ ...item, referenceLabel: `图${idx + 1}` })),
    );
  }, []);

  const handleUseResultAsReference = useCallback(
    (result: BrandStyleGeneratedResult) => {
      if (attachments.length >= 4) {
        showBrandStyleToast('error', '参考图已满 4 张，请先移除一张');
        return;
      }
      const resolvedUrl = resolveBrandStyleAssetUrl(result.imageUrl);
      setAttachments((prev) => [
        ...prev,
        {
          id: `ref_${result.id}_${Date.now()}`,
          referenceLabel: `图${prev.length + 1}`,
          name: `候选图 ${result.rank}`,
          filename: `candidate_${result.rank}.png`,
          mimeType: 'image/png',
          sizeBytes: 0,
          width: result.width,
          height: result.height,
          dataUrl: resolvedUrl,
          assetDataUrl: resolvedUrl,
          imageUrl: resolvedUrl,
        },
      ]);
      showBrandStyleToast('success', `已将候选图设为 图${attachments.length + 1} 参考图`);
    },
    [attachments.length],
  );

  const toggleMaterial = useCallback((id: string) => {
    setSelectedMaterialIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const handleCompleteSkillPrompt = useCallback(async () => {
    if (!promptInput.trim()) {
      showBrandStyleToast('error', '请先输入包含 /Skill 触发词的描述');
      return;
    }
    setCompletingSkill(true);
    try {
      const res = await completeBrandStyleScenarioAgent({ content: promptInput, selectionAssets: attachments });
      setPromptInput(res.prompt);
      showBrandStyleToast('success', `已通过「${res.scenarioAgent?.agentName || 'Skill'}」扩写生成提示词`);
    } catch (err) {
      showBrandStyleToast('error', err instanceof Error ? err.message : 'Skill 扩写失败');
    } finally {
      setCompletingSkill(false);
    }
  }, [promptInput, attachments]);

  const handleGenerate = useCallback(async () => {
    if (!promptInput.trim() && attachments.length === 0 && !operationScenarioId) {
      showBrandStyleToast('error', '请输入画面描述或上传参考图');
      return;
    }
    setSending(true);
    try {
      let targetConvId = activeConvId;
      let currentList = conversations;
      if (!targetConvId) {
        const created = await createBrandStyleConversation({
          title: promptInput.trim().slice(0, 18) || '新创作',
          modelId,
          agentId,
        });
        targetConvId = created.id;
        currentList = [created, ...conversations];
        setActiveConvId(targetConvId);
      }

      const res = await sendBrandStyleMessage(targetConvId, {
        content: promptInput,
        modelId,
        agentId,
        materialPresetIds: selectedMaterialIds,
        colorPaletteId: colorPaletteId || undefined,
        shapeArchitectureId: shapeArchitectureId || undefined,
        operationScenarioId: operationScenarioId || undefined,
        aspectRatio,
        resolution,
        batchSize,
        selectionAssets: attachments,
      });

      onConversationsChange([res.conversation, ...currentList.filter((c) => c.id !== res.conversation.id)]);
      setPromptInput('');
      showBrandStyleToast('success', `成功生成 ${res.task.results.length} 张候选图`);
    } catch (err) {
      showBrandStyleToast('error', err instanceof Error ? err.message : '生成失败');
    } finally {
      setSending(false);
    }
  }, [
    promptInput,
    attachments,
    operationScenarioId,
    activeConvId,
    conversations,
    modelId,
    agentId,
    selectedMaterialIds,
    colorPaletteId,
    shapeArchitectureId,
    aspectRatio,
    resolution,
    batchSize,
    onConversationsChange,
  ]);

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden gap-3 px-5 pb-4">
      <BrandStyleStudioSidebar
        conversations={conversations}
        filteredConversations={filteredConversations}
        activeConvId={activeConvId}
        convSearch={convSearch}
        onConvSearchChange={setConvSearch}
        onSelectConversation={setActiveConvId}
        onNewConversation={() => void handleNewConversation()}
        onDeleteConversation={(id) => void handleDeleteConversation(id)}
      />

      <Card className="flex-1 flex flex-col min-h-0 overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
            <span className="text-xs font-semibold text-on-surface truncate">
              {activeConversation?.title || tr('新建品牌视觉创作')}
            </span>
            <Badge variant="theme" size="xs">
              {enabledImageModels.find((m) => m.id === modelId)?.name || modelId}
            </Badge>
            {agentId && (
              <Badge variant="blue" size="xs">
                {enabledAgents.find((a) => a.id === agentId)?.name || agentId}
              </Badge>
            )}
            {selectedMaterialIds.length > 0 && (
              <Badge variant="violet" size="xs">
                {tr('材质')} ×{selectedMaterialIds.length}
              </Badge>
            )}
            {colorPaletteId && (
              <Badge variant="amber" size="xs">
                {selectedPalette?.name}
              </Badge>
            )}
            <Badge variant="default" size="xs">
              {aspectRatio} · {resolution.toUpperCase()} · {batchSize}{tr('张')}
            </Badge>
          </div>
        </div>

        <BrandStyleStudioMessageList
          activeConversation={activeConversation}
          onPreviewResult={setPreviewResult}
          onUseAsReference={handleUseResultAsReference}
        />

        <div className="border-t border-outline p-3 space-y-2 bg-surface">
          {enabledSkills.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-on-surface-muted">{tr('快捷 Skill：')}</span>
              {enabledSkills.map((skill) => (
                <button
                  key={skill.id}
                  type="button"
                  onClick={() => {
                    if (!promptInput.startsWith(skill.trigger)) {
                      setPromptInput(`${skill.trigger} ${promptInput.replace(/^\/\S+\s*/, '')}`.trim() + ' ');
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-outline bg-surface-hover px-2.5 py-0.5 text-[11px] font-medium text-on-surface hover:border-[var(--theme-primary)] transition-colors"
                >
                  <Wand2 size={11} />
                  <span>{skill.trigger}</span>
                </button>
              ))}
              {promptInput.trim().startsWith('/') && (
                <Button
                  size="xs"
                  variant="outline"
                  shape="pill"
                  disabled={completingSkill}
                  onClick={handleCompleteSkillPrompt}
                >
                  {completingSkill ? <Loader2 size={11} className="animate-spin" /> : <Sparkles size={11} />}
                  <span>{tr('使用 Skill 扩写 Prompt')}</span>
                </Button>
              )}
            </div>
          )}

          {attachments.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {attachments.map((item, idx) => (
                <div
                  key={item.id}
                  className="relative flex items-center gap-2 rounded-lg border border-outline bg-surface-hover pr-2 pl-1.5 py-1 text-xs"
                >
                  {item.dataUrl ? (
                    <img src={item.dataUrl} alt={item.filename} className="h-8 w-8 rounded object-cover" />
                  ) : null}
                  <div className="min-w-0">
                    <div className="font-semibold text-[11px] text-[var(--theme-primary-text)]">
                      {item.referenceLabel || `图${idx + 1}`}
                    </div>
                    <div className="truncate max-w-[100px] text-[10px] text-on-surface-muted">
                      {item.filename}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleRemoveAttachment(item.id)}
                    className="rounded-full p-0.5 text-on-surface-muted hover:text-on-surface"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}

          <Textarea
            rows={3}
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                if (!sending) void handleGenerate();
              }
            }}
            placeholder={tr(
              '描述你想生成的画面（例如：“参考图2的材质，给图1修改材质，保持图1颜色不变” 或输入 /微缩世界 触发场景 Skill）… (⌘/Ctrl + Enter 发送)',
            )}
            className="text-xs resize-none"
          />

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                hidden
                onChange={handleFilesSelected}
              />
              <Button variant="outline" size="sm" shape="pill" onClick={() => fileInputRef.current?.click()}>
                <ImagePlus size={14} />
                <span>{tr('添加参考图')} ({attachments.length}/4)</span>
              </Button>
              <span className="text-[11px] text-on-surface-muted hidden sm:inline">
                {tr('支持 图1~图4 跨图结构/材质/配色迁移')}
              </span>
            </div>

            <Button variant="default" size="sm" shape="pill" disabled={sending} onClick={handleGenerate}>
              {sending ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
              <span>{sending ? tr('正在生成…') : tr('开始生成')}</span>
            </Button>
          </div>
        </div>
      </Card>

      <BrandStyleStudioControls
        enabledImageModels={enabledImageModels}
        enabledAgents={enabledAgents}
        enabledScenarios={enabledScenarios}
        enabledPalettes={enabledPalettes}
        enabledShapes={enabledShapes}
        filteredMaterials={filteredMaterials}
        modelId={modelId}
        onModelIdChange={setModelId}
        agentId={agentId}
        onAgentIdChange={setAgentId}
        operationScenarioId={operationScenarioId}
        onOperationScenarioIdChange={setOperationScenarioId}
        colorPaletteId={colorPaletteId}
        onColorPaletteIdChange={setColorPaletteId}
        selectedPalette={selectedPalette}
        shapeArchitectureId={shapeArchitectureId}
        onShapeArchitectureIdChange={setShapeArchitectureId}
        selectedMaterialIds={selectedMaterialIds}
        onToggleMaterial={toggleMaterial}
        onClearMaterials={() => setSelectedMaterialIds([])}
        materialSearch={materialSearch}
        onMaterialSearchChange={setMaterialSearch}
        aspectRatio={aspectRatio}
        onAspectRatioChange={setAspectRatio}
        resolution={resolution}
        onResolutionChange={setResolution}
        batchSize={batchSize}
        onBatchSizeChange={setBatchSize}
        onResetAll={() => {
          setAgentId('');
          setSelectedMaterialIds([]);
          setColorPaletteId('');
          setShapeArchitectureId('');
          setOperationScenarioId('');
        }}
      />

      <BrandStyleStudioPreviewModal
        previewResult={previewResult}
        onClose={() => setPreviewResult(null)}
        onUseAsReference={handleUseResultAsReference}
      />
    </div>
  );
}
