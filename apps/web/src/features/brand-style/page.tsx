import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import {
  Button,
  PageHeader,
  ShimmerListSkeleton,
  Switch,
} from '@/components/ui';
import { showBrandStyleToast } from './toast';
import { tr, useUiText } from '@/i18n/uiText';
import { fetchBrandStyleBootstrap } from './api';
import { BrandStyleAdminView } from './BrandStyleAdminView';
import { BrandStyleDebugView } from './BrandStyleDebugView';
import { BrandStyleStudioView } from './BrandStyleStudioView';
import type {
  BrandStyleConversation,
  BrandStyleStoredConfig,
} from './types';

type BrandStyleTab = 'studio' | 'presets' | 'debug';

const EMPTY_CONFIG: BrandStyleStoredConfig = {
  models: [],
  agents: [],
  materials: [],
  colorPalettes: [],
  shapeArchitectures: [],
  operationScenarios: [],
  scenarioAgents: [],
  scenarioAgentCases: [],
};

export default function BrandStylePage() {
  useUiText();

  const [activeTab, setActiveTab] = useState<BrandStyleTab>('studio');
  const [config, setConfig] = useState<BrandStyleStoredConfig>(EMPTY_CONFIG);
  const [conversations, setConversations] = useState<BrandStyleConversation[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const loadBootstrap = useCallback(async (isSilent = false) => {
    if (isSilent) setRefreshing(true);
    else setLoading(true);
    try {
      const data = await fetchBrandStyleBootstrap();
      setConfig(data.config);
      setConversations(data.conversations || []);
    } catch (err) {
      showBrandStyleToast('error', err instanceof Error ? err.message : '加载品牌风格工作台失败');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadBootstrap(false);
  }, [loadBootstrap]);

  return (
    <div className="flex h-full w-full flex-col min-h-0 overflow-hidden">
      <PageHeader
        title={tr('品牌风格 · Brand Style')}
        subtitle={tr(
          '3D 图标与品牌视觉生成引擎 · 融合品牌预设、63 种材质球、配色方案、形状架构与 /Skill 场景智能体',
        )}
        actions={
          <div className="flex items-center gap-2.5">
            <Switch<BrandStyleTab>
              value={activeTab}
              onChange={setActiveTab}
              size="md"
              variant="ghost"
              options={[
                { value: 'studio', label: tr('创作工作台') },
                { value: 'presets', label: tr('预设与 Skill 库') },
                { value: 'debug', label: tr('Prompt 调试台') },
              ]}
            />
            <Button
              variant="outline"
              size="sm"
              shape="pill"
              disabled={refreshing}
              onClick={() => void loadBootstrap(true)}
            >
              <RefreshCw
                size={13}
                className={refreshing ? 'animate-spin' : undefined}
              />
              <span>{tr('刷新')}</span>
            </Button>
          </div>
        }
      />

      {loading ? (
        <div className="flex-1 p-5">
          <ShimmerListSkeleton />
        </div>
      ) : (
        <div className="flex flex-1 min-h-0 flex-col overflow-hidden">
          <div
            style={{
              display: activeTab === 'studio' ? 'flex' : 'none',
              flex: 1,
              minHeight: 0,
            }}
          >
            <BrandStyleStudioView
              config={config}
              conversations={conversations}
              onConversationsChange={setConversations}
            />
          </div>

          <div
            style={{
              display: activeTab === 'presets' ? 'flex' : 'none',
              flex: 1,
              minHeight: 0,
            }}
          >
            <BrandStyleAdminView
              config={config}
              onRefresh={() => loadBootstrap(true)}
            />
          </div>

          <div
            style={{
              display: activeTab === 'debug' ? 'flex' : 'none',
              flex: 1,
              minHeight: 0,
            }}
          >
            <BrandStyleDebugView config={config} />
          </div>
        </div>
      )}
    </div>
  );
}
