export interface RemoteConfigStore<TConfig> {
  enabled: boolean;
  read(): Promise<TConfig | undefined>;
  write(config: TConfig): Promise<void>;
}

interface SupabaseConfigStoreOptions {
  url: string;
  serviceRoleKey: string;
  tableName?: string;
  rowId?: string;
}

export class SupabaseConfigStore<TConfig> implements RemoteConfigStore<TConfig> {
  readonly enabled: boolean;
  private readonly baseUrl: string;
  private readonly restUrl: string;
  private readonly assetNodesUrl: string;
  private readonly serviceRoleKey: string;
  private readonly rowId: string;
  private readonly kvPath: string;

  constructor(options: SupabaseConfigStoreOptions) {
    const url = options.url.replace(/\/+$/, "");
    this.baseUrl = url;
    this.serviceRoleKey = options.serviceRoleKey;
    this.rowId = options.rowId || "default";
    this.kvPath = "_plugin_kv/brand-style/shared/config";
    this.restUrl = `${url}/rest/v1/${options.tableName || "brand_style_config"}`;
    this.assetNodesUrl = `${url}/rest/v1/asset_nodes`;
    this.enabled = Boolean(url && this.serviceRoleKey);
  }

  async read(): Promise<TConfig | undefined> {
    if (!this.enabled) {
      return undefined;
    }

    const response = await fetch(`${this.restUrl}?id=eq.${encodeURIComponent(this.rowId)}&select=payload`, {
      headers: this.headers(),
    });

    if (response.status === 404) {
      return this.readFromHostAssetNodes();
    }

    if (!response.ok) {
      throw new Error(`读取 Supabase 配置失败：HTTP ${response.status}`);
    }

    const rows = await response.json() as Array<{ payload?: TConfig }>;
    return rows[0]?.payload;
  }

  async write(config: TConfig): Promise<void> {
    if (!this.enabled) {
      return;
    }

    const response = await fetch(`${this.restUrl}?on_conflict=id`, {
      method: "POST",
      headers: {
        ...this.headers(),
        "Content-Type": "application/json",
        Prefer: "resolution=merge-duplicates",
      },
      body: JSON.stringify({
        id: this.rowId,
        payload: config,
        updated_at: new Date().toISOString(),
      }),
    });

    if (response.status === 404) {
      await this.writeToHostAssetNodes(config);
      return;
    }

    if (!response.ok) {
      throw new Error(`写入 Supabase 配置失败：HTTP ${response.status}`);
    }
  }

  private async readFromHostAssetNodes(): Promise<TConfig | undefined> {
    const response = await fetch(
      `${this.assetNodesUrl}?path=eq.${encodeURIComponent(this.kvPath)}&select=id,content&limit=1`,
      { headers: this.headers() },
    );
    if (!response.ok) {
      return undefined;
    }
    const rows = await response.json() as Array<{ id?: string; content?: string }>;
    const raw = rows[0]?.content;
    if (!raw) return undefined;
    try {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (parsed && typeof parsed === "object" && "__offloaded_oss_key__" in parsed) {
        return undefined;
      }
      return parsed as TConfig;
    } catch {
      return undefined;
    }
  }

  private async writeToHostAssetNodes(config: TConfig): Promise<void> {
    const serialized = JSON.stringify(config);
    const existingResp = await fetch(
      `${this.assetNodesUrl}?path=eq.${encodeURIComponent(this.kvPath)}&select=id&limit=1`,
      { headers: this.headers() },
    );
    const existingRows = existingResp.ok
      ? (await existingResp.json() as Array<{ id?: string }>)
      : [];
    const existingId = existingRows[0]?.id;
    if (existingId) {
      const patchResp = await fetch(
        `${this.assetNodesUrl}?id=eq.${encodeURIComponent(existingId)}`,
        {
          method: "PATCH",
          headers: {
            ...this.headers(),
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            name: "config",
            content: serialized,
            updated_at: new Date().toISOString(),
          }),
        },
      );
      if (!patchResp.ok) {
        throw new Error(`写入宿主数据库配置失败：HTTP ${patchResp.status}`);
      }
      return;
    }
    const insertResp = await fetch(this.assetNodesUrl, {
      method: "POST",
      headers: {
        ...this.headers(),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        name: "config",
        node_type: "text",
        path: this.kvPath,
        content: serialized,
        image_url: "",
        sort_order: 0,
      }),
    });
    if (!insertResp.ok) {
      throw new Error(`写入宿主数据库配置失败：HTTP ${insertResp.status}`);
    }
  }

  private headers(): HeadersInit {
    return {
      apikey: this.serviceRoleKey,
      Authorization: `Bearer ${this.serviceRoleKey}`,
    };
  }
}
