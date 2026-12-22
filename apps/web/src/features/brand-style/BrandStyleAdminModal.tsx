import { useRef, type ChangeEvent } from 'react';
import { ImagePlus, Loader2 } from 'lucide-react';
import {
  Button,
  Input,
  Modal,
  ModalCloseButton,
  Select,
  Textarea,
} from '@/components/ui';
import { tr } from '@/i18n/uiText';
import { resolveBrandStyleAssetUrl } from './api';

export type ResourceTab =
  | 'agents'
  | 'materials'
  | 'color-palettes'
  | 'shape-architectures'
  | 'scenario-agents'
  | 'scenario-agent-cases'
  | 'operation-scenarios'
  | 'models';

interface BrandStyleAdminModalProps {
  activeTab: ResourceTab;
  tabLabel: string;
  editingItem: Record<string, unknown> | null;
  saving: boolean;
  uploadingImage: boolean;
  onChangeItem: (next: Record<string, unknown> | null) => void;
  onSave: () => void;
  onUploadPreviewImage: (e: ChangeEvent<HTMLInputElement>) => void;
}

export function BrandStyleAdminModal({
  activeTab,
  tabLabel,
  editingItem,
  saving,
  uploadingImage,
  onChangeItem,
  onSave,
  onUploadPreviewImage,
}: BrandStyleAdminModalProps) {
  const imgInputRef = useRef<HTMLInputElement>(null);

  return (
    <Modal
      open={Boolean(editingItem)}
      onClose={() => onChangeItem(null)}
      className="w-full max-w-xl p-5"
    >
      <ModalCloseButton onClick={() => onChangeItem(null)} />
      {editingItem && (
        <div className="space-y-3.5">
          <h3 className="text-sm font-semibold text-on-surface">
            {editingItem.id ? tr('编辑') : tr('新建')} {tr(tabLabel)}
          </h3>

          {'title' in editingItem && activeTab === 'scenario-agent-cases' ? (
            <div className="space-y-1">
              <label className="text-xs font-medium text-on-surface-secondary">
                {tr('案例标题')}
              </label>
              <Input
                value={String(editingItem.title || '')}
                onChange={(e) =>
                  onChangeItem({ ...editingItem, title: e.target.value })
                }
                className="text-xs"
              />
            </div>
          ) : (
            <div className="space-y-1">
              <label className="text-xs font-medium text-on-surface-secondary">
                {tr('名称')}
              </label>
              <Input
                value={String(editingItem.name || '')}
                onChange={(e) =>
                  onChangeItem({ ...editingItem, name: e.target.value })
                }
                className="text-xs"
              />
            </div>
          )}

          {activeTab !== 'scenario-agent-cases' && activeTab !== 'models' && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-on-surface-secondary">
                {tr('描述说明')}
              </label>
              <Input
                value={String(editingItem.description || '')}
                onChange={(e) =>
                  onChangeItem({ ...editingItem, description: e.target.value })
                }
                className="text-xs"
              />
            </div>
          )}

          {activeTab === 'scenario-agents' && (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-medium text-on-surface-secondary">
                  {tr('触发指令 (Trigger)')}
                </label>
                <Input
                  value={String(editingItem.trigger || '')}
                  onChange={(e) =>
                    onChangeItem({ ...editingItem, trigger: e.target.value })
                  }
                  placeholder="/微缩世界"
                  className="text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-on-surface-secondary">
                  {tr('输出模式')}
                </label>
                <Select
                  value={String(editingItem.outputMode || 'prompt_sections')}
                  onValueChange={(v) =>
                    onChangeItem({ ...editingItem, outputMode: v })
                  }
                  className="w-full"
                  options={[
                    { value: 'prompt_sections', label: 'Markdown 双段落 (prompt_main)' },
                    { value: 'json_final_prompt', label: 'JSON (finalPrompt)' },
                  ]}
                />
              </div>
            </div>
          )}

          {activeTab === 'color-palettes' && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-on-surface-secondary">
                {tr('色卡列表（英文逗号分隔 Hex）')}
              </label>
              <Input
                value={
                  Array.isArray(editingItem.colors)
                    ? (editingItem.colors as string[]).join(', ')
                    : ''
                }
                onChange={(e) =>
                  onChangeItem({
                    ...editingItem,
                    colors: e.target.value
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="#2563EB, #60A5FA, #DBEAFE"
                className="text-xs"
              />
            </div>
          )}

          {activeTab === 'materials' && (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-medium text-on-surface-secondary">
                  {tr('预览色 (Hex)')}
                </label>
                <Input
                  value={String(editingItem.previewColor || '#60a5fa')}
                  onChange={(e) =>
                    onChangeItem({
                      ...editingItem,
                      previewColor: e.target.value,
                    })
                  }
                  className="text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-on-surface-secondary">
                  {tr('材质缩略图')}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    ref={imgInputRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={onUploadPreviewImage}
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    shape="pill"
                    disabled={uploadingImage}
                    onClick={() => imgInputRef.current?.click()}
                  >
                    {uploadingImage ? (
                      <Loader2 size={12} className="animate-spin" />
                    ) : (
                      <ImagePlus size={12} />
                    )}
                    <span>{tr('上传图片')}</span>
                  </Button>
                  {Boolean(editingItem.previewImageUrl) && (
                    <img
                      src={resolveBrandStyleAssetUrl(
                        String(editingItem.previewImageUrl),
                      )}
                      alt="preview"
                      className="h-7 w-7 rounded object-cover border border-outline"
                    />
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'models' && (
            <div className="grid grid-cols-2 gap-2.5">
              <div className="space-y-1">
                <label className="text-xs font-medium text-on-surface-secondary">
                  {tr('上游模型标识 (Model ID)')}
                </label>
                <Input
                  value={String(editingItem.model || '')}
                  onChange={(e) =>
                    onChangeItem({ ...editingItem, model: e.target.value })
                  }
                  className="text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-on-surface-secondary">
                  {tr('环境变量密钥名 (apiKeyEnv)')}
                </label>
                <Select
                  value={String(editingItem.apiKeyEnv || 'FINTOPIA_API_KEY')}
                  onValueChange={(v) =>
                    onChangeItem({ ...editingItem, apiKeyEnv: v })
                  }
                  className="w-full"
                  options={[
                    { value: 'FINTOPIA_API_KEY', label: 'FINTOPIA_API_KEY / AI_KEY' },
                    { value: 'GOOGLE_API_TOKEN', label: 'GOOGLE_API_TOKEN (Gemini)' },
                    { value: 'YUNWU_LANGUAGE_API_KEY', label: 'LAOZHANG / YUNWU_KEY' },
                  ]}
                />
              </div>
            </div>
          )}

          {(activeTab === 'agents' || activeTab === 'scenario-agents') && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-on-surface-secondary">
                {tr('系统提示词 (System Prompt)')}
              </label>
              <Textarea
                rows={6}
                value={String(editingItem.systemPrompt || '')}
                onChange={(e) =>
                  onChangeItem({
                    ...editingItem,
                    systemPrompt: e.target.value,
                  })
                }
                className="text-xs"
              />
            </div>
          )}

          {(activeTab === 'materials' ||
            activeTab === 'color-palettes' ||
            activeTab === 'shape-architectures') && (
            <div className="space-y-1">
              <label className="text-xs font-medium text-on-surface-secondary">
                {tr('提示词规则 (Prompt)')}
              </label>
              <Textarea
                rows={5}
                value={String(editingItem.prompt || '')}
                onChange={(e) =>
                  onChangeItem({ ...editingItem, prompt: e.target.value })
                }
                className="text-xs"
              />
            </div>
          )}

          {activeTab === 'operation-scenarios' && (
            <>
              <div className="space-y-1">
                <label className="text-xs font-medium text-on-surface-secondary">
                  {tr('固定提示词 (Fixed Prompt)')}
                </label>
                <Textarea
                  rows={4}
                  value={String(editingItem.fixedPrompt || '')}
                  onChange={(e) =>
                    onChangeItem({
                      ...editingItem,
                      fixedPrompt: e.target.value,
                    })
                  }
                  className="text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-on-surface-secondary">
                  {tr('可变提示词模板 (Variable Prompt)')}
                </label>
                <Textarea
                  rows={3}
                  value={String(editingItem.variablePrompt || '')}
                  onChange={(e) =>
                    onChangeItem({
                      ...editingItem,
                      variablePrompt: e.target.value,
                    })
                  }
                  className="text-xs"
                />
              </div>
            </>
          )}

          {activeTab === 'scenario-agent-cases' && (
            <>
              <div className="space-y-1">
                <label className="text-xs font-medium text-on-surface-secondary">
                  {tr('用户输入需求 (User Input)')}
                </label>
                <Input
                  value={String(editingItem.userInput || '')}
                  onChange={(e) =>
                    onChangeItem({
                      ...editingItem,
                      userInput: e.target.value,
                    })
                  }
                  className="text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-medium text-on-surface-secondary">
                  {tr('优秀正向 Prompt (Positive Prompt)')}
                </label>
                <Textarea
                  rows={5}
                  value={String(editingItem.positivePrompt || '')}
                  onChange={(e) =>
                    onChangeItem({
                      ...editingItem,
                      positivePrompt: e.target.value,
                    })
                  }
                  className="text-xs"
                />
              </div>
            </>
          )}

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-outline">
            <Button
              variant="outline"
              size="sm"
              shape="pill"
              onClick={() => onChangeItem(null)}
            >
              {tr('取消')}
            </Button>
            <Button
              variant="default"
              size="sm"
              shape="pill"
              disabled={saving}
              onClick={onSave}
            >
              {saving && <Loader2 size={13} className="animate-spin" />}
              <span>{tr('保存配置')}</span>
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}
