import { useCallback, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { Edit3, FileUp, Loader2, Plus, Trash2 } from 'lucide-react';
import { Badge, Button, Card, IconButton, Input } from '@/components/ui';
import { showBrandStyleToast } from './toast';
import { tr, useUiText } from '@/i18n/uiText';
import {
  deleteBrandStyleConfigItem,
  importBrandStyleAgentMarkdown,
  resolveBrandStyleAssetUrl,
  uploadBrandStyleAsset,
  upsertBrandStyleConfigItem,
} from './api';
import { BrandStyleAdminModal, type ResourceTab } from './BrandStyleAdminModal';
import type { BrandStyleStoredConfig } from './types';

const RESOURCE_TABS: Array<{ id: ResourceTab; label: string; desc: string }> = [
  { id: 'agents', label: '品牌预设', desc: '管理整体 3D 视觉渲染方案、系统提示词与默认负向约束（支持 Markdown 导入）' },
  { id: 'materials', label: '材质球库', desc: '管理 63+ 种表面材质球、预览色/缩略图与材质修饰提示词' },
  { id: 'color-palettes', label: '配色方案', desc: '管理品牌主辅色板（Hex 色卡）与色彩转译提示词' },
  { id: 'shape-architectures', label: '形状架构', desc: '管理图标倒角、体块厚度与几何造型结构约束' },
  { id: 'scenario-agents', label: '场景 Skill', desc: '维护 /微缩世界、/单体舞台、/金融图标 等结构化场景智能体' },
  { id: 'scenario-agent-cases', label: 'Skill 案例库', desc: '沉淀优秀生成案例（Few-shot 记忆检索），提升场景 Skill 稳定性' },
  { id: 'operation-scenarios', label: '运营场景', desc: '管理固定场景模板与可变提示词片段' },
  { id: 'models', label: '模型路由', desc: '管理生图与语言编排模型配置（API Key 统一引用 Hub/Banana 环境变量）' },
];

interface BrandStyleAdminViewProps {
  config: BrandStyleStoredConfig;
  onRefresh: () => Promise<void>;
}

export function BrandStyleAdminView({ config, onRefresh }: BrandStyleAdminViewProps) {
  useUiText();

  const [activeTab, setActiveTab] = useState<ResourceTab>('agents');
  const [search, setSearch] = useState('');
  const [editingItem, setEditingItem] = useState<Record<string, unknown> | null>(null);
  const [saving, setSaving] = useState(false);
  const [importingMd, setImportingMd] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const mdInputRef = useRef<HTMLInputElement>(null);

  const currentTabMeta = useMemo(
    () => RESOURCE_TABS.find((t) => t.id === activeTab) || RESOURCE_TABS[0],
    [activeTab],
  );

  const rawItems = useMemo<Array<Record<string, unknown>>>(() => {
    switch (activeTab) {
      case 'agents':
        return config.agents as unknown as Array<Record<string, unknown>>;
      case 'materials':
        return config.materials as unknown as Array<Record<string, unknown>>;
      case 'color-palettes':
        return config.colorPalettes as unknown as Array<Record<string, unknown>>;
      case 'shape-architectures':
        return config.shapeArchitectures as unknown as Array<Record<string, unknown>>;
      case 'scenario-agents':
        return config.scenarioAgents as unknown as Array<Record<string, unknown>>;
      case 'scenario-agent-cases':
        return config.scenarioAgentCases as unknown as Array<Record<string, unknown>>;
      case 'operation-scenarios':
        return config.operationScenarios as unknown as Array<Record<string, unknown>>;
      case 'models':
        return config.models as unknown as Array<Record<string, unknown>>;
    }
  }, [activeTab, config]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rawItems;
    return rawItems.filter((item) => {
      const title = String(item.name || item.title || item.id || '').toLowerCase();
      const desc = String(
        item.description || item.prompt || item.systemPrompt || item.userInput || '',
      ).toLowerCase();
      return title.includes(q) || desc.includes(q);
    });
  }, [rawItems, search]);

  const openNewModal = useCallback(() => {
    if (activeTab === 'agents') {
      setEditingItem({
        name: '',
        description: '',
        systemPrompt: '',
        defaultNegativeRules: ['不要改变图形语义', '不要复杂背景'],
        driverModelId: 'nano-banana-pro',
        enabled: true,
      });
    } else if (activeTab === 'materials') {
      setEditingItem({
        name: '',
        description: '',
        prompt: '',
        previewColor: '#60a5fa',
        previewImageUrl: '',
        enabled: true,
      });
    } else if (activeTab === 'color-palettes') {
      setEditingItem({
        name: '',
        description: '',
        colors: ['#2563EB', '#60A5FA', '#DBEAFE'],
        prompt: '',
        enabled: true,
      });
    } else if (activeTab === 'shape-architectures') {
      setEditingItem({ name: '', description: '', prompt: '', enabled: true });
    } else if (activeTab === 'scenario-agents') {
      setEditingItem({
        name: '',
        trigger: '/新技能',
        description: '',
        skillRole: '',
        systemPrompt: '',
        fixedPositivePrompt: '',
        fixedNegativePrompt: '',
        outputMode: 'prompt_sections',
        driverModelId: 'gemini-3-1-pro',
        enabled: true,
      });
    } else if (activeTab === 'scenario-agent-cases') {
      setEditingItem({
        scenarioAgentId: config.scenarioAgents[0]?.id || 'miniature-world',
        title: '',
        userInput: '',
        positivePrompt: '',
        tags: [],
        rating: 'excellent',
        notes: '',
        enabled: true,
      });
    } else if (activeTab === 'operation-scenarios') {
      setEditingItem({
        name: '',
        description: '',
        fixedPrompt: '',
        variablePrompt: '',
        enabled: true,
      });
    } else {
      setEditingItem({
        name: '',
        provider: 'fintopia',
        model: 'gpt-image-2.6-flare',
        apiUrl: 'https://all-in-one-ai.fintopia.tech',
        apiKeyEnv: 'FINTOPIA_API_KEY',
        apiStyle: 'openai',
        purpose: 'image',
        quality: 'high',
        enabled: true,
      });
    }
  }, [activeTab, config.scenarioAgents]);

  const handleSaveItem = useCallback(async () => {
    if (!editingItem) return;
    setSaving(true);
    try {
      await upsertBrandStyleConfigItem(activeTab, editingItem);
      await onRefresh();
      setEditingItem(null);
      showBrandStyleToast('success', '已保存配置');
    } catch (err) {
      showBrandStyleToast('error', err instanceof Error ? err.message : '保存失败');
    } finally {
      setSaving(false);
    }
  }, [activeTab, editingItem, onRefresh]);

  const handleToggleEnabled = useCallback(
    async (item: Record<string, unknown>) => {
      try {
        await upsertBrandStyleConfigItem(activeTab, {
          ...item,
          enabled: !item.enabled,
        });
        await onRefresh();
      } catch (err) {
        showBrandStyleToast('error', err instanceof Error ? err.message : '更新状态失败');
      }
    },
    [activeTab, onRefresh],
  );

  const handleDeleteItem = useCallback(
    async (id: string) => {
      try {
        await deleteBrandStyleConfigItem(activeTab, id);
        await onRefresh();
        showBrandStyleToast('success', '已删除配置项');
      } catch (err) {
        showBrandStyleToast('error', err instanceof Error ? err.message : '删除失败');
      }
    },
    [activeTab, onRefresh],
  );

  const handleImportMarkdownFile = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file) return;
      setImportingMd(true);
      try {
        const text = await file.text();
        const created = await importBrandStyleAgentMarkdown(text);
        await onRefresh();
        showBrandStyleToast('success', `已从 Markdown 导入品牌预设「${created.name}」`);
      } catch (err) {
        showBrandStyleToast('error', err instanceof Error ? err.message : 'Markdown 导入失败');
      } finally {
        setImportingMd(false);
      }
    },
    [onRefresh],
  );

  const handleUploadPreviewImage = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = '';
      if (!file || !editingItem) return;
      setUploadingImage(true);
      try {
        const res = await uploadBrandStyleAsset(file, 'material-thumbnails');
        setEditingItem((prev) => (prev ? { ...prev, previewImageUrl: res.url } : prev));
        showBrandStyleToast('success', '已上传缩略图至 OSS');
      } catch (err) {
        showBrandStyleToast('error', err instanceof Error ? err.message : '上传缩略图失败');
      } finally {
        setUploadingImage(false);
      }
    },
    [editingItem],
  );

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden gap-4 px-5 pb-4">
      <Card className="w-56 shrink-0 flex flex-col min-h-0 p-2.5 gap-1">
        {RESOURCE_TABS.map((tab) => {
          const active = tab.id === activeTab;
          const count =
            tab.id === 'agents'
              ? config.agents.length
              : tab.id === 'materials'
                ? config.materials.length
                : tab.id === 'color-palettes'
                  ? config.colorPalettes.length
                  : tab.id === 'shape-architectures'
                    ? config.shapeArchitectures.length
                    : tab.id === 'scenario-agents'
                      ? config.scenarioAgents.length
                      : tab.id === 'scenario-agent-cases'
                        ? config.scenarioAgentCases.length
                        : tab.id === 'operation-scenarios'
                          ? config.operationScenarios.length
                          : config.models.length;

          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id);
                setSearch('');
              }}
              className={`flex items-center justify-between rounded-control px-3 py-2 text-xs transition-colors ${
                active
                  ? 'bg-[var(--theme-primary-bg)] text-[var(--theme-primary-text)] font-semibold'
                  : 'text-on-surface hover:bg-surface-hover'
              }`}
            >
              <span>{tr(tab.label)}</span>
              <Badge variant={active ? 'theme' : 'default'} size="xs">
                {count}
              </Badge>
            </button>
          );
        })}
      </Card>

      <Card className="flex-1 flex flex-col min-h-0 overflow-hidden p-4 gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline pb-3">
          <div>
            <h3 className="text-sm font-semibold text-on-surface">
              {tr(currentTabMeta.label)} ({filteredItems.length})
            </h3>
            <p className="mt-0.5 text-xs text-on-surface-secondary">
              {tr(currentTabMeta.desc)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr('搜索名称或提示词…')}
              className="h-8 w-52 text-xs"
            />
            {activeTab === 'agents' && (
              <>
                <input
                  ref={mdInputRef}
                  type="file"
                  accept=".md,text/markdown,text/plain"
                  hidden
                  onChange={handleImportMarkdownFile}
                />
                <Button
                  variant="outline"
                  size="sm"
                  shape="pill"
                  disabled={importingMd}
                  onClick={() => mdInputRef.current?.click()}
                >
                  {importingMd ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <FileUp size={13} />
                  )}
                  <span>{tr('导入 Markdown')}</span>
                </Button>
              </>
            )}
            <Button variant="default" size="sm" shape="pill" onClick={openNewModal}>
              <Plus size={14} />
              <span>{tr('新建')}</span>
            </Button>
          </div>
        </div>

        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 pr-1">
          {filteredItems.map((item) => {
            const id = String(item.id || '');
            const title = String(item.name || item.title || id);
            const desc = String(
              item.description || item.skillRole || item.userInput || item.model || '',
            );
            const bodyText = String(
              item.prompt ||
                item.systemPrompt ||
                item.positivePrompt ||
                item.fixedPrompt ||
                item.apiUrl ||
                '',
            );
            const enabled = Boolean(item.enabled ?? true);
            const thumbUrl = resolveBrandStyleAssetUrl(
              String(item.previewImageUrl || item.thumbnailUrl || item.imageUrl || ''),
            );
            const colors = Array.isArray(item.colors) ? (item.colors as string[]) : [];

            return (
              <div
                key={id}
                className="flex flex-col justify-between rounded-xl border border-outline bg-surface-hover/50 p-3.5 gap-2.5 hover:border-outline-hover transition-colors"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      {thumbUrl ? (
                        <img
                          src={thumbUrl}
                          alt={title}
                          loading="lazy"
                          className="h-9 w-9 rounded-lg object-cover shrink-0 border border-outline"
                        />
                      ) : item.previewColor ? (
                        <span
                          className="h-7 w-7 rounded-full shrink-0 border border-black/15"
                          style={{ backgroundColor: String(item.previewColor) }}
                        />
                      ) : null}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-on-surface truncate">
                          {title}
                        </div>
                        {desc && (
                          <div className="text-[11px] text-on-surface-secondary truncate">
                            {desc}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {typeof item.trigger === 'string' && item.trigger && (
                        <Badge variant="violet" size="xs">
                          {item.trigger}
                        </Badge>
                      )}
                      <button type="button" onClick={() => void handleToggleEnabled(item)}>
                        <Badge variant={enabled ? 'success' : 'default'} size="xs">
                          {enabled ? tr('启用') : tr('停用')}
                        </Badge>
                      </button>
                    </div>
                  </div>

                  {colors.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      {colors.map((c, idx) => (
                        <span
                          key={`${c}_${idx}`}
                          title={c}
                          className="h-4 w-4 rounded-full border border-black/15"
                          style={{ backgroundColor: c }}
                        />
                      ))}
                    </div>
                  )}

                  {bodyText && (
                    <p className="text-[11px] text-on-surface-muted line-clamp-3 leading-relaxed">
                      {bodyText}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-outline/60">
                  <span className="text-[10px] text-on-surface-muted truncate max-w-[160px]">
                    ID: {id}
                  </span>
                  <div className="flex items-center gap-1">
                    <IconButton
                      size="xs"
                      variant="ghost"
                      aria-label="编辑"
                      onClick={() => setEditingItem({ ...item })}
                    >
                      <Edit3 size={13} />
                    </IconButton>
                    <IconButton
                      size="xs"
                      variant="ghost"
                      aria-label="删除"
                      onClick={() => void handleDeleteItem(id)}
                    >
                      <Trash2 size={13} />
                    </IconButton>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <BrandStyleAdminModal
        activeTab={activeTab}
        tabLabel={currentTabMeta.label}
        editingItem={editingItem}
        saving={saving}
        uploadingImage={uploadingImage}
        onChangeItem={setEditingItem}
        onSave={() => void handleSaveItem()}
        onUploadPreviewImage={(e) => void handleUploadPreviewImage(e)}
      />
    </div>
  );
}
