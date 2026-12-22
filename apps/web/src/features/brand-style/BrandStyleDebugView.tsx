import { useCallback, useMemo, useState } from 'react';
import { Bug, Loader2, Sparkles } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  Select,
  Textarea,
} from '@/components/ui';
import { showBrandStyleToast } from './toast';
import { tr, useUiText } from '@/i18n/uiText';
import { previewBrandStylePrompt } from './api';
import type {
  BrandStyleDebugPromptResponse,
  BrandStyleStoredConfig,
} from './types';

interface BrandStyleDebugViewProps {
  config: BrandStyleStoredConfig;
}

export function BrandStyleDebugView({ config }: BrandStyleDebugViewProps) {
  useUiText();

  const imageModels = useMemo(
    () => config.models.filter((m) => m.enabled && (m.purpose || 'image') === 'image'),
    [config.models],
  );
  const agents = useMemo(() => config.agents.filter((a) => a.enabled), [config.agents]);
  const materials = useMemo(
    () => config.materials.filter((m) => m.enabled),
    [config.materials],
  );
  const palettes = useMemo(
    () => config.colorPalettes.filter((p) => p.enabled),
    [config.colorPalettes],
  );
  const shapes = useMemo(
    () => config.shapeArchitectures.filter((s) => s.enabled),
    [config.shapeArchitectures],
  );
  const scenarios = useMemo(
    () => config.operationScenarios.filter((s) => s.enabled),
    [config.operationScenarios],
  );

  const [modelId, setModelId] = useState(() => imageModels[0]?.id || 'fintopia-gpt-image-2');
  const [agentId, setAgentId] = useState(() => agents[0]?.id || '');
  const [materialId, setMaterialId] = useState('');
  const [colorPaletteId, setColorPaletteId] = useState('');
  const [shapeArchitectureId, setShapeArchitectureId] = useState('');
  const [operationScenarioId, setOperationScenarioId] = useState('');
  const [aspectRatio, setAspectRatio] = useState('1:1');
  const [resolution, setResolution] = useState<'1k' | '2k' | '4k'>('1k');
  const [content, setContent] = useState(
    '参考图2的磨砂玻璃材质，给图1修改材质，保持图1原有色彩不变',
  );
  const [mockRefCount, setMockRefCount] = useState<string>('2');
  const [loading, setLoading] = useState(false);
  const [debugOutput, setDebugOutput] = useState<BrandStyleDebugPromptResponse | null>(
    null,
  );

  const handleRunDebug = useCallback(async () => {
    setLoading(true);
    try {
      const refCount = Math.min(4, Math.max(0, Number(mockRefCount) || 0));
      const selectionAssets = Array.from({ length: refCount }, (_, i) => ({
        id: `debug_ref_${i + 1}`,
        referenceLabel: `图${i + 1}`,
        name: `测试参考图 ${i + 1}`,
        filename: `ref_${i + 1}.png`,
        mimeType: 'image/png',
        sizeBytes: 1024,
        width: 1024,
        height: 1024,
        dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
      }));
      const res = await previewBrandStylePrompt({
        content,
        modelId,
        agentId,
        materialPresetIds: materialId ? [materialId] : [],
        colorPaletteId: colorPaletteId || undefined,
        shapeArchitectureId: shapeArchitectureId || undefined,
        operationScenarioId: operationScenarioId || undefined,
        aspectRatio,
        resolution,
        batchSize: 1,
        selectionAssets,
      });
      setDebugOutput(res);
    } catch (err) {
      showBrandStyleToast('error', err instanceof Error ? err.message : 'Prompt 预览失败');
    } finally {
      setLoading(false);
    }
  }, [
    content,
    mockRefCount,
    modelId,
    agentId,
    materialId,
    colorPaletteId,
    shapeArchitectureId,
    operationScenarioId,
    aspectRatio,
    resolution,
  ]);

  return (
    <div className="flex flex-1 min-h-0 overflow-hidden gap-4 px-5 pb-4">
      {/* 左侧：调试输入面 */}
      <Card className="w-96 shrink-0 flex flex-col min-h-0 overflow-y-auto p-4 gap-3">
        <div className="flex items-center gap-2">
          <Bug size={15} className="text-[var(--theme-primary-text)]" />
          <span className="text-xs font-semibold text-on-surface">
            {tr('Prompt 编排与优先级去重调试')}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-[11px] text-on-surface-secondary">{tr('目标模型')}</label>
            <Select
              value={modelId}
              onValueChange={setModelId}
              className="w-full"
              options={imageModels.map((m) => ({ value: m.id, label: m.name }))}
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] text-on-surface-secondary">
              {tr('模拟参考图数量')}
            </label>
            <Select
              value={mockRefCount}
              onValueChange={setMockRefCount}
              className="w-full"
              options={[
                { value: '0', label: '0 张（纯文生图）' },
                { value: '1', label: '1 张（图1）' },
                { value: '2', label: '2 张（图1、图2）' },
                { value: '3', label: '3 张（图1~图3）' },
                { value: '4', label: '4 张（图1~图4）' },
              ]}
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] text-on-surface-secondary">{tr('品牌预设')}</label>
          <Select
            value={agentId}
            onValueChange={setAgentId}
            className="w-full"
            options={[
              { value: '', label: tr('未选择品牌预设') },
              ...agents.map((a) => ({ value: a.id, label: a.name })),
            ]}
          />
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-[11px] text-on-surface-secondary">{tr('手动材质')}</label>
            <Select
              value={materialId}
              onValueChange={setMaterialId}
              className="w-full"
              options={[
                { value: '', label: tr('不指定材质') },
                ...materials.map((m) => ({ value: m.id, label: m.name })),
              ]}
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] text-on-surface-secondary">{tr('手动配色')}</label>
            <Select
              value={colorPaletteId}
              onValueChange={setColorPaletteId}
              className="w-full"
              options={[
                { value: '', label: tr('不指定配色') },
                ...palettes.map((p) => ({ value: p.id, label: p.name })),
              ]}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-[11px] text-on-surface-secondary">{tr('手动形状')}</label>
            <Select
              value={shapeArchitectureId}
              onValueChange={setShapeArchitectureId}
              className="w-full"
              options={[
                { value: '', label: tr('不指定形状') },
                ...shapes.map((s) => ({ value: s.id, label: s.name })),
              ]}
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] text-on-surface-secondary">{tr('运营场景')}</label>
            <Select
              value={operationScenarioId}
              onValueChange={setOperationScenarioId}
              className="w-full"
              options={[
                { value: '', label: tr('不使用运营场景') },
                ...scenarios.map((s) => ({ value: s.id, label: s.name })),
              ]}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <div className="space-y-1">
            <label className="text-[11px] text-on-surface-secondary">{tr('比例')}</label>
            <Select
              value={aspectRatio}
              onValueChange={setAspectRatio}
              className="w-full"
              options={[
                { value: '1:1', label: '1:1' },
                { value: '4:3', label: '4:3' },
                { value: '3:4', label: '3:4' },
                { value: '16:9', label: '16:9' },
                { value: '9:16', label: '9:16' },
              ]}
            />
          </div>
          <div className="space-y-1">
            <label className="text-[11px] text-on-surface-secondary">{tr('清晰度')}</label>
            <Select
              value={resolution}
              onValueChange={(v) => setResolution(v as '1k' | '2k' | '4k')}
              className="w-full"
              options={[
                { value: '1k', label: '1K' },
                { value: '2k', label: '2K' },
                { value: '4k', label: '4K' },
              ]}
            />
          </div>
        </div>

        <div className="space-y-1">
          <label className="text-[11px] text-on-surface-secondary">
            {tr('测试提示词（支持 /Skill 触发词）')}
          </label>
          <Textarea
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            className="text-xs"
          />
        </div>

        <Button
          variant="default"
          shape="pill"
          disabled={loading}
          onClick={handleRunDebug}
          className="w-full justify-center"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}
          <span>{tr('运行 Prompt 编排预览（不消耗生图配额）')}</span>
        </Button>
      </Card>

      {/* 右侧：调试分析输出 */}
      <Card className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
        {!debugOutput ? (
          <div className="flex h-full items-center justify-center text-xs text-on-surface-muted">
            {tr('点击左侧「运行 Prompt 编排预览」查看正负向 Prompt 合成与优先级去重结果')}
          </div>
        ) : (
          <>
            {/* 命中配置摘要 */}
            <div className="space-y-2">
              <h4 className="text-xs font-semibold text-on-surface">
                {tr('1. 命中配置摘要 (Resolved Config)')}
              </h4>
              <div className="flex flex-wrap gap-1.5">
                <Badge variant="theme">
                  模型: {debugOutput.resolvedConfig.model.name}
                </Badge>
                <Badge variant="blue">
                  品牌预设: {debugOutput.resolvedConfig.styleSkill.name}
                </Badge>
                {debugOutput.resolvedConfig.materials.map((m) => (
                  <Badge key={m.id} variant="violet">
                    材质: {m.name}
                  </Badge>
                ))}
                {debugOutput.resolvedConfig.colorPalette && (
                  <Badge variant="amber">
                    配色: {debugOutput.resolvedConfig.colorPalette.name}
                  </Badge>
                )}
                {debugOutput.resolvedConfig.shapeArchitecture && (
                  <Badge variant="sky">
                    形状: {debugOutput.resolvedConfig.shapeArchitecture.name}
                  </Badge>
                )}
                <Badge variant="default">
                  参考图: {debugOutput.resolvedConfig.referenceImageCount} 张
                </Badge>
              </div>
            </div>

            {/* 最终正向 Prompt */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold text-on-surface">
                {tr('2. 最终正向提示词 (Positive Prompt)')}
              </h4>
              <div className="rounded-xl border border-outline bg-surface-hover p-3 text-xs leading-relaxed whitespace-pre-wrap text-on-surface">
                {debugOutput.positivePrompt || '（空）'}
              </div>
            </div>

            {/* 最终负向 Prompt */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold text-on-surface">
                {tr('3. 最终负向约束 (Negative Prompt)')}
              </h4>
              <div className="rounded-xl border border-outline bg-surface-hover p-3 text-xs leading-relaxed whitespace-pre-wrap text-on-surface-secondary">
                {debugOutput.negativePrompt || '（空）'}
              </div>
            </div>

            {/* 优先级去重剔除片段 */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold text-on-surface">
                {tr('4. 优先级覆盖剔除的低优片段')} (
                {debugOutput.removedLowPrioritySegments.length})
              </h4>
              {debugOutput.removedLowPrioritySegments.length === 0 ? (
                <div className="text-xs text-on-surface-muted">
                  {tr('无冲突剔除（未手动指定覆盖品牌预设的配色/材质/形状）')}
                </div>
              ) : (
                <div className="space-y-2">
                  {debugOutput.removedLowPrioritySegments.map((seg, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-outline bg-surface-hover p-2.5 text-xs space-y-1"
                    >
                      <div className="flex items-center gap-2">
                        <Badge variant="warning" size="xs">
                          {seg.heading}
                        </Badge>
                        <span className="text-[11px] text-on-surface-muted">
                          原因: {seg.reason}
                        </span>
                      </div>
                      <div className="text-on-surface-secondary whitespace-pre-wrap">
                        {seg.content}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 场景 Skill 调试输出 */}
            {debugOutput.scenarioAgent?.isScenarioAgentApplied && (
              <div className="space-y-1.5">
                <h4 className="text-xs font-semibold text-on-surface">
                  {tr('5. 场景 Skill 推理详情')} ({debugOutput.scenarioAgent.agentName})
                </h4>
                <div className="rounded-xl border border-outline bg-surface-hover p-3 text-xs space-y-1.5">
                  <div>
                    <strong>触发词：</strong> {debugOutput.scenarioAgent.trigger} ·{' '}
                    <strong>主题：</strong> {debugOutput.scenarioAgent.userTheme}
                  </div>
                  {debugOutput.scenarioAgent.error ? (
                    <div className="text-red-500">{debugOutput.scenarioAgent.error}</div>
                  ) : (
                    <div className="whitespace-pre-wrap text-on-surface-secondary">
                      {debugOutput.scenarioAgent.promptMain ||
                        debugOutput.scenarioAgent.rawOutput}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* 最终脱敏请求 Payload */}
            <div className="space-y-1.5">
              <h4 className="text-xs font-semibold text-on-surface">
                {tr('6. 发往模型的最终 Payload (JSON)')}
              </h4>
              <pre className="rounded-xl border border-outline bg-surface-hover p-3 text-[11px] overflow-x-auto text-on-surface-secondary">
                {JSON.stringify(debugOutput.finalModelPayload, null, 2)}
              </pre>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
