import { Card, Input, Select } from '@/components/ui';
import { tr } from '@/i18n/uiText';
import { resolveBrandStyleAssetUrl } from './api';
import type {
  BrandStyleAgent,
  BrandStyleColorPalette,
  BrandStyleMaterial,
  BrandStyleModel,
  BrandStyleOperationScenario,
  BrandStyleShapeArchitecture,
} from './types';

interface BrandStyleStudioControlsProps {
  enabledImageModels: BrandStyleModel[];
  enabledAgents: BrandStyleAgent[];
  enabledScenarios: BrandStyleOperationScenario[];
  enabledPalettes: BrandStyleColorPalette[];
  enabledShapes: BrandStyleShapeArchitecture[];
  filteredMaterials: BrandStyleMaterial[];
  modelId: string;
  onModelIdChange: (id: string) => void;
  agentId: string;
  onAgentIdChange: (id: string) => void;
  operationScenarioId: string;
  onOperationScenarioIdChange: (id: string) => void;
  colorPaletteId: string;
  onColorPaletteIdChange: (id: string) => void;
  selectedPalette?: BrandStyleColorPalette;
  shapeArchitectureId: string;
  onShapeArchitectureIdChange: (id: string) => void;
  selectedMaterialIds: string[];
  onToggleMaterial: (id: string) => void;
  onClearMaterials: () => void;
  materialSearch: string;
  onMaterialSearchChange: (val: string) => void;
  aspectRatio: string;
  onAspectRatioChange: (val: string) => void;
  resolution: '1k' | '2k' | '4k';
  onResolutionChange: (val: '1k' | '2k' | '4k') => void;
  batchSize: number;
  onBatchSizeChange: (val: number) => void;
  onResetAll: () => void;
}

export function BrandStyleStudioControls({
  enabledImageModels,
  enabledAgents,
  enabledScenarios,
  enabledPalettes,
  enabledShapes,
  filteredMaterials,
  modelId,
  onModelIdChange,
  agentId,
  onAgentIdChange,
  operationScenarioId,
  onOperationScenarioIdChange,
  colorPaletteId,
  onColorPaletteIdChange,
  selectedPalette,
  shapeArchitectureId,
  onShapeArchitectureIdChange,
  selectedMaterialIds,
  onToggleMaterial,
  onClearMaterials,
  materialSearch,
  onMaterialSearchChange,
  aspectRatio,
  onAspectRatioChange,
  resolution,
  onResolutionChange,
  batchSize,
  onBatchSizeChange,
  onResetAll,
}: BrandStyleStudioControlsProps) {
  return (
    <Card className="w-72 shrink-0 flex flex-col min-h-0 overflow-y-auto p-3.5 gap-3">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-on-surface">{tr('生成设置')}</span>
        {(agentId ||
          selectedMaterialIds.length > 0 ||
          colorPaletteId ||
          shapeArchitectureId ||
          operationScenarioId) && (
          <button
            type="button"
            onClick={onResetAll}
            className="text-[11px] text-on-surface-muted hover:text-on-surface"
          >
            {tr('重置搭配')}
          </button>
        )}
      </div>

      <div className="space-y-1">
        <label className="text-[11px] font-medium text-on-surface-secondary">
          {tr('生图模型')}
        </label>
        <Select
          value={modelId}
          onValueChange={onModelIdChange}
          className="w-full"
          options={enabledImageModels.map((m) => ({
            value: m.id,
            label: m.name,
          }))}
        />
      </div>

      <div className="space-y-1">
        <label className="text-[11px] font-medium text-on-surface-secondary">
          {tr('品牌预设 (Style Agent)')}
        </label>
        <Select
          value={agentId}
          onValueChange={onAgentIdChange}
          className="w-full"
          options={[
            { value: '', label: tr('未选择品牌预设') },
            ...enabledAgents.map((a) => ({ value: a.id, label: a.name })),
          ]}
        />
      </div>

      <div className="space-y-1">
        <label className="text-[11px] font-medium text-on-surface-secondary">
          {tr('运营场景模板')}
        </label>
        <Select
          value={operationScenarioId}
          onValueChange={onOperationScenarioIdChange}
          className="w-full"
          options={[
            { value: '', label: tr('不使用运营场景') },
            ...enabledScenarios.map((s) => ({ value: s.id, label: s.name })),
          ]}
        />
      </div>

      <div className="space-y-1">
        <label className="text-[11px] font-medium text-on-surface-secondary">
          {tr('配色方案')}
        </label>
        <Select
          value={colorPaletteId}
          onValueChange={onColorPaletteIdChange}
          className="w-full"
          options={[
            { value: '', label: tr('未选择配色（默认/原图）') },
            ...enabledPalettes.map((p) => ({ value: p.id, label: p.name })),
          ]}
        />
        {selectedPalette && selectedPalette.colors?.length > 0 && (
          <div className="flex items-center gap-1.5 pt-1">
            {selectedPalette.colors.map((hex, i) => (
              <span
                key={`${hex}_${i}`}
                title={hex}
                className="h-4 w-4 rounded-full border border-black/15"
                style={{ backgroundColor: hex }}
              />
            ))}
            <span className="text-[10px] text-on-surface-muted truncate">
              {selectedPalette.colors.join(', ')}
            </span>
          </div>
        )}
      </div>

      <div className="space-y-1">
        <label className="text-[11px] font-medium text-on-surface-secondary">
          {tr('形状架构')}
        </label>
        <Select
          value={shapeArchitectureId}
          onValueChange={onShapeArchitectureIdChange}
          className="w-full"
          options={[
            { value: '', label: tr('未选择形状架构') },
            ...enabledShapes.map((s) => ({ value: s.id, label: s.name })),
          ]}
        />
      </div>

      <div className="space-y-1.5 flex-1 min-h-[160px] flex flex-col">
        <div className="flex items-center justify-between">
          <label className="text-[11px] font-medium text-on-surface-secondary">
            {tr('材质球（可多选）')}
          </label>
          {selectedMaterialIds.length > 0 && (
            <button
              type="button"
              onClick={onClearMaterials}
              className="text-[10px] text-on-surface-muted hover:text-on-surface"
            >
              {tr('清空')} ({selectedMaterialIds.length})
            </button>
          )}
        </div>
        <Input
          value={materialSearch}
          onChange={(e) => onMaterialSearchChange(e.target.value)}
          placeholder={tr('筛选 63 种材质…')}
          className="h-7 text-xs"
        />
        <div className="flex-1 min-h-0 overflow-y-auto grid grid-cols-2 gap-1.5 pr-0.5 pt-0.5">
          {filteredMaterials.map((mat) => {
            const checked = selectedMaterialIds.includes(mat.id);
            const thumb = resolveBrandStyleAssetUrl(mat.previewImageUrl);
            return (
              <button
                key={mat.id}
                type="button"
                onClick={() => onToggleMaterial(mat.id)}
                title={mat.description || mat.prompt}
                className={`flex items-center gap-1.5 rounded-lg border px-2 py-1.5 text-left text-[11px] transition-colors ${
                  checked
                    ? 'border-[var(--theme-primary)] bg-[var(--theme-primary-bg)] text-[var(--theme-primary-text)] font-medium'
                    : 'border-outline bg-surface hover:bg-surface-hover text-on-surface'
                }`}
              >
                {thumb ? (
                  <img
                    src={thumb}
                    alt={mat.name}
                    loading="lazy"
                    className="h-5 w-5 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <span
                    className="h-4 w-4 rounded-full shrink-0 border border-black/10"
                    style={{ backgroundColor: mat.previewColor || '#94a3b8' }}
                  />
                )}
                <span className="truncate">{mat.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 pt-1 border-t border-outline">
        <div className="space-y-1">
          <label className="text-[10px] font-medium text-on-surface-secondary">
            {tr('比例')}
          </label>
          <Select
            value={aspectRatio}
            onValueChange={onAspectRatioChange}
            className="w-full min-w-0 px-2"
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
          <label className="text-[10px] font-medium text-on-surface-secondary">
            {tr('清晰度')}
          </label>
          <Select
            value={resolution}
            onValueChange={(v) => onResolutionChange(v as '1k' | '2k' | '4k')}
            className="w-full min-w-0 px-2"
            options={[
              { value: '1k', label: '1K' },
              { value: '2k', label: '2K' },
              { value: '4k', label: '4K' },
            ]}
          />
        </div>

        <div className="space-y-1">
          <label className="text-[10px] font-medium text-on-surface-secondary">
            {tr('张数')}
          </label>
          <Select
            value={String(batchSize)}
            onValueChange={(v) => onBatchSizeChange(Number(v) || 1)}
            className="w-full min-w-0 px-2"
            options={[
              { value: '1', label: '1 张' },
              { value: '2', label: '2 张' },
              { value: '3', label: '3 张' },
              { value: '4', label: '4 张' },
            ]}
          />
        </div>
      </div>
    </Card>
  );
}
