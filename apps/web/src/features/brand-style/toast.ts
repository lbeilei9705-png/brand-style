import { toast } from '@/components/shadcn/toast';

export type BrandStyleToastType = 'success' | 'error' | 'info' | 'warning';

export function showBrandStyleToast(
  type: BrandStyleToastType,
  message: string,
  duration = 4000,
) {
  const text = String(message ?? '').trim();
  if (!text) return;
  toast.add({
    type,
    title: text,
    timeout: duration,
    priority: type === 'error' ? 'high' : 'low',
  });
}
