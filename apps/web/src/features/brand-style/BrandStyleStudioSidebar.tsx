import { Download, MessageSquarePlus, Sparkles, Trash2, ZoomIn } from 'lucide-react';
import {
  Button,
  Card,
  IconButton,
  Input,
  Modal,
  ModalCloseButton,
} from '@/components/ui';
import { tr } from '@/i18n/uiText';
import { resolveBrandStyleAssetUrl } from './api';
import type {
  BrandStyleConversation,
  BrandStyleGeneratedResult,
  BrandStyleSelectionAsset,
} from './types';

export function readFileAsSelectionAsset(file: File, index: number): Promise<BrandStyleSelectionAsset> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('读取图片文件失败'));
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const img = new Image();
      img.onload = () => {
        resolve({
          id: `upload_${Date.now()}_${index}`,
          referenceLabel: `图${index + 1}`,
          name: file.name.replace(/\.[^.]+$/, ''),
          filename: file.name,
          mimeType: file.type || 'image/png',
          sizeBytes: file.size,
          width: img.naturalWidth || undefined,
          height: img.naturalHeight || undefined,
          dataUrl,
          assetDataUrl: dataUrl,
        });
      };
      img.onerror = () => {
        resolve({
          id: `upload_${Date.now()}_${index}`,
          referenceLabel: `图${index + 1}`,
          name: file.name.replace(/\.[^.]+$/, ''),
          filename: file.name,
          mimeType: file.type || 'image/png',
          sizeBytes: file.size,
          dataUrl,
          assetDataUrl: dataUrl,
        });
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}

interface BrandStyleStudioSidebarProps {
  conversations: BrandStyleConversation[];
  filteredConversations: BrandStyleConversation[];
  activeConvId: string;
  convSearch: string;
  onConvSearchChange: (val: string) => void;
  onSelectConversation: (id: string) => void;
  onNewConversation: () => void;
  onDeleteConversation: (id: string) => void;
}

export function BrandStyleStudioSidebar({
  conversations,
  filteredConversations,
  activeConvId,
  convSearch,
  onConvSearchChange,
  onSelectConversation,
  onNewConversation,
  onDeleteConversation,
}: BrandStyleStudioSidebarProps) {
  return (
    <Card className="w-64 shrink-0 flex flex-col min-h-0 overflow-hidden p-3 gap-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold text-on-surface">
          {tr('历史会话')} ({conversations.length})
        </span>
        <Button variant="default" size="sm" shape="pill" onClick={onNewConversation}>
          <MessageSquarePlus size={13} />
          <span>{tr('新建创作')}</span>
        </Button>
      </div>

      <Input
        value={convSearch}
        onChange={(e) => onConvSearchChange(e.target.value)}
        placeholder={tr('搜索历史会话…')}
        className="h-8 text-xs"
      />

      <div className="flex-1 min-h-0 overflow-y-auto space-y-1 pr-0.5">
        {filteredConversations.length === 0 ? (
          <div className="py-10 text-center text-xs text-on-surface-muted">
            {tr('暂无历史会话')}
          </div>
        ) : (
          filteredConversations.map((conv) => {
            const active = conv.id === activeConvId;
            return (
              <div
                key={conv.id}
                onClick={() => onSelectConversation(conv.id)}
                className={`group flex items-center justify-between gap-2 rounded-control px-2.5 py-2 text-xs cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--theme-primary-bg)] text-[var(--theme-primary-text)] font-medium'
                    : 'text-on-surface hover:bg-surface-hover'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="truncate">{conv.title || '新对话'}</div>
                  <div className="mt-0.5 text-[11px] text-on-surface-muted truncate">
                    {conv.messages?.length || 0} {tr('条消息')} · {(conv.updatedAt || '').slice(0, 10)}
                  </div>
                </div>
                <IconButton
                  size="xs"
                  variant="ghost"
                  aria-label="删除会话"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDeleteConversation(conv.id);
                  }}
                  className="opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <Trash2 size={12} />
                </IconButton>
              </div>
            );
          })
        )}
      </div>
    </Card>
  );
}

interface BrandStyleStudioMessageListProps {
  activeConversation: BrandStyleConversation | null;
  onPreviewResult: (result: BrandStyleGeneratedResult) => void;
  onUseAsReference: (result: BrandStyleGeneratedResult) => void;
}

export function BrandStyleStudioMessageList({
  activeConversation,
  onPreviewResult,
  onUseAsReference,
}: BrandStyleStudioMessageListProps) {
  return (
    <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">
      {!activeConversation || activeConversation.messages.length === 0 ? (
        <div className="flex h-full flex-col items-center justify-center text-center max-w-md mx-auto gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[var(--theme-primary-bg)] text-[var(--theme-primary-text)]">
            <Sparkles size={20} />
          </div>
          <h3 className="text-sm font-semibold text-on-surface">
            {tr('开始品牌 3D 图标与视觉创作')}
          </h3>
          <p className="text-xs text-on-surface-secondary leading-relaxed">
            {tr(
              '支持上传最多 4 张参考图（通过“图1、图2”指定结构、材质或配色迁移），右侧可自由组合品牌预设、63 种材质球、配色与形状架构，或点击下方 /Skill 触发场景智能体。',
            )}
          </p>
        </div>
      ) : (
        activeConversation.messages.map((msg) => {
          const isUser = msg.role === 'user';
          return (
            <div key={msg.id} className={`flex flex-col gap-2 ${isUser ? 'items-end' : 'items-start'}`}>
              <div
                className={`max-w-2xl rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed ${
                  isUser
                    ? 'bg-[var(--theme-primary)] text-white'
                    : 'bg-surface-hover text-on-surface border border-outline'
                }`}
              >
                <div className="whitespace-pre-wrap break-words">
                  {msg.content || (isUser ? tr('（仅参考图输入）') : '')}
                </div>
                {msg.selectionAssets && msg.selectionAssets.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {msg.selectionAssets.map((asset, i) => {
                      const previewUrl = resolveBrandStyleAssetUrl(
                        asset.dataUrl || asset.assetDataUrl || asset.imageUrl,
                      );
                      return (
                        <div
                          key={`${msg.id}_asset_${i}`}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-black/20 px-2 py-1 text-[11px]"
                        >
                          {previewUrl ? (
                            <img src={previewUrl} alt={asset.filename} className="h-6 w-6 rounded object-cover" />
                          ) : null}
                          <span className="font-semibold">{asset.referenceLabel || `图${i + 1}`}</span>
                          <span className="opacity-80 truncate max-w-[120px]">{asset.filename}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {!isUser && msg.results && msg.results.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 w-full max-w-3xl mt-1">
                  {msg.results.map((res) => {
                    const imgUrl = resolveBrandStyleAssetUrl(res.imageUrl);
                    return (
                      <div
                        key={res.id}
                        className="group relative overflow-hidden rounded-xl border border-outline bg-surface-hover aspect-square flex items-center justify-center"
                      >
                        <img src={imgUrl} alt={`候选图 ${res.rank}`} className="h-full w-full object-contain" />
                        <div className="absolute inset-x-0 bottom-0 flex items-center justify-between gap-1 bg-black/65 backdrop-blur-sm px-2 py-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <span className="text-[11px] text-white font-medium">
                            #{res.rank} ({res.width}×{res.height})
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              title={tr('放大预览')}
                              onClick={() => onPreviewResult(res)}
                              className="rounded p-1 text-white/85 hover:bg-white/20 hover:text-white"
                            >
                              <ZoomIn size={13} />
                            </button>
                            <button
                              type="button"
                              title={tr('设为下一轮参考图')}
                              onClick={() => onUseAsReference(res)}
                              className="rounded px-1.5 py-0.5 text-[10px] font-medium bg-white/20 text-white hover:bg-white/30"
                            >
                              {tr('参考')}
                            </button>
                            <a
                              href={imgUrl}
                              download={`brand-style-${res.rank}.png`}
                              target="_blank"
                              rel="noreferrer"
                              title={tr('下载图片')}
                              className="rounded p-1 text-white/85 hover:bg-white/20 hover:text-white"
                            >
                              <Download size={13} />
                            </a>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })
      )}
    </div>
  );
}

interface BrandStyleStudioPreviewModalProps {
  previewResult: BrandStyleGeneratedResult | null;
  onClose: () => void;
  onUseAsReference: (result: BrandStyleGeneratedResult) => void;
}

export function BrandStyleStudioPreviewModal({
  previewResult,
  onClose,
  onUseAsReference,
}: BrandStyleStudioPreviewModalProps) {
  return (
    <Modal open={Boolean(previewResult)} onClose={onClose} className="max-w-3xl p-4">
      <ModalCloseButton onClick={onClose} />
      {previewResult && (
        <div className="space-y-3">
          <div className="text-sm font-semibold text-on-surface">
            {tr('候选图')} #{previewResult.rank} ({previewResult.width}×{previewResult.height})
          </div>
          <div className="flex items-center justify-center rounded-xl bg-black/20 p-2 max-h-[72vh] overflow-hidden">
            <img
              src={resolveBrandStyleAssetUrl(previewResult.imageUrl)}
              alt={`候选图 ${previewResult.rank}`}
              className="max-h-[68vh] w-auto object-contain rounded-lg"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              size="sm"
              shape="pill"
              onClick={() => {
                onUseAsReference(previewResult);
                onClose();
              }}
            >
              {tr('作为下一轮参考图')}
            </Button>
            <a
              href={resolveBrandStyleAssetUrl(previewResult.imageUrl)}
              download={`brand-style-${previewResult.rank}.png`}
              target="_blank"
              rel="noreferrer"
            >
              <Button variant="default" size="sm" shape="pill">
                <Download size={13} />
                <span>{tr('下载原图')}</span>
              </Button>
            </a>
          </div>
        </div>
      )}
    </Modal>
  );
}
