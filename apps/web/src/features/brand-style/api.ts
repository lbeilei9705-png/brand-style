import { API_BASES, resolveHubApiUrl } from '@/services/apiBase';
import type {
  BrandStyleAgent,
  BrandStyleConversation,
  BrandStyleDebugPromptResponse,
  BrandStyleGenerationTask,
  BrandStyleSelectionAsset,
  BrandStyleSendMessagePayload,
  BrandStyleStoredConfig,
} from './types';

function apiUrl(path: string): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  const full = `/api/brand-style${clean}`;
  return API_BASES.hub ? `${API_BASES.hub}${full}` : full;
}

export function resolveBrandStyleAssetUrl(url?: string | null): string {
  if (!url) return '';
  if (url.startsWith('data:') || url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }
  if (url.startsWith('/assets/oss/') || url.startsWith('/assets/materials/')) {
    return resolveHubApiUrl(`/api/brand-style${url}`);
  }
  if (url.startsWith('/api/')) {
    return resolveHubApiUrl(url);
  }
  return url;
}

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const resp = await fetch(apiUrl(path), {
    ...init,
    credentials: 'include',
    headers: {
      ...(init?.body && !(init.body instanceof FormData)
        ? { 'Content-Type': 'application/json' }
        : {}),
      ...(init?.headers || {}),
    },
  });
  const data = await resp.json().catch(() => ({}));
  if (!resp.ok) {
    const detail =
      (data && typeof data === 'object' && ('detail' in data || 'error' in data)
        ? String((data as { detail?: unknown; error?: unknown }).detail || (data as { error?: unknown }).error)
        : '') || `请求失败 (${resp.status})`;
    throw new Error(detail);
  }
  return data as T;
}

export async function fetchBrandStyleBootstrap(): Promise<{
  config: BrandStyleStoredConfig;
  conversations: BrandStyleConversation[];
}> {
  return requestJson('/bootstrap');
}

export async function createBrandStyleConversation(input: {
  title?: string;
  modelId: string;
  agentId: string;
}): Promise<BrandStyleConversation> {
  const res = await requestJson<{ conversation: BrandStyleConversation }>('/conversations', {
    method: 'POST',
    body: JSON.stringify(input),
  });
  return res.conversation;
}

export async function fetchBrandStyleConversation(id: string): Promise<{
  conversation: BrandStyleConversation;
  tasks: BrandStyleGenerationTask[];
}> {
  return requestJson(`/conversations/${encodeURIComponent(id)}`);
}

export async function deleteBrandStyleConversation(id: string): Promise<void> {
  await requestJson(`/conversations/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export async function sendBrandStyleMessage(
  conversationId: string,
  payload: BrandStyleSendMessagePayload,
): Promise<{
  conversation: BrandStyleConversation;
  task: BrandStyleGenerationTask;
}> {
  return requestJson(`/conversations/${encodeURIComponent(conversationId)}/messages`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function previewBrandStylePrompt(
  payload: BrandStyleSendMessagePayload,
): Promise<BrandStyleDebugPromptResponse> {
  return requestJson('/debug-prompt', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function completeBrandStyleScenarioAgent(input: {
  content: string;
  selectionAssets: BrandStyleSelectionAsset[];
}): Promise<{
  prompt: string;
  promptFixedPositive?: string;
  promptNegative?: string;
  scenarioAgent: BrandStyleDebugPromptResponse['scenarioAgent'];
}> {
  return requestJson('/scenario-agent/complete', {
    method: 'POST',
    body: JSON.stringify(input),
  });
}

export async function upsertBrandStyleConfigItem<T extends Record<string, unknown>>(
  resource:
    | 'models'
    | 'agents'
    | 'materials'
    | 'color-palettes'
    | 'shape-architectures'
    | 'operation-scenarios'
    | 'scenario-agents'
    | 'scenario-agent-cases',
  item: T,
): Promise<T> {
  const res = await requestJson<{ item: T }>(`/config/${resource}`, {
    method: 'POST',
    body: JSON.stringify(item),
  });
  return res.item;
}

export async function deleteBrandStyleConfigItem(
  resource:
    | 'models'
    | 'agents'
    | 'materials'
    | 'color-palettes'
    | 'shape-architectures'
    | 'operation-scenarios'
    | 'scenario-agents'
    | 'scenario-agent-cases',
  itemId: string,
): Promise<void> {
  await requestJson(`/config/${resource}/${encodeURIComponent(itemId)}`, {
    method: 'DELETE',
  });
}

export async function importBrandStyleAgentMarkdown(
  markdown: string,
  driverModelId?: string,
): Promise<BrandStyleAgent> {
  const res = await requestJson<{ item: BrandStyleAgent }>('/config/agents/import-md', {
    method: 'POST',
    body: JSON.stringify({ markdown, driverModelId }),
  });
  return res.item;
}

export async function uploadBrandStyleAsset(
  file: File,
  category = 'reference',
): Promise<{ objectKey: string; url: string }> {
  const form = new FormData();
  form.append('file', file);
  form.append('category', category);
  return requestJson(`/assets?category=${encodeURIComponent(category)}`, {
    method: 'POST',
    body: form,
  });
}
