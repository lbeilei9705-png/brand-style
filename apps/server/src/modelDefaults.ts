import type { ModelConfig } from "../../../packages/shared/src/index.ts";

const fintopiaGptImageModel: ModelConfig = {
  id: "fintopia-gpt-image-2",
  name: "Fintopia GPT Image 2",
  provider: "fintopia",
  model: "gpt-image-2",
  apiUrl: "https://all-in-one-ai.fintopia.tech/openai",
  apiKeyEnv: "FINTOPIA_API_KEY",
  apiVersion: "",
  apiStyle: "openai",
  apiPath: "",
  purpose: "image",
  quality: "auto",
  enabled: true,
  createdAt: "2026-05-08T16:27:18.677Z",
  updatedAt: "2026-12-09T06:44:00.000Z",
};

const mockPreviewModel: ModelConfig = {
  id: "mock-preview", name: "Mock Preview", provider: "mock", model: "mock-preview",
  purpose: "image", quality: "auto", enabled: true,
  createdAt: "2026-05-08T16:27:18.677Z", updatedAt: "2026-05-28T08:00:00.000Z",
};

const gemini31ProModel: ModelConfig = {
  id: "gemini-3-1-pro", name: "Gemini 3.1 Pro", provider: "fintopia",
  model: "gemini-3.1-pro-preview",
  apiUrl: process.env.GOOGLE_GEMINI_PROXY_URL
    || ((process.env.SUPABASE_URL || "").includes(".supabase.co")
      ? `${(process.env.SUPABASE_URL || "").replace(/\/+$/, "")}/functions/v1/gemini-proxy`
      : (process.env.CREATIVEHUB_AI_OPENAI_BASE || process.env.FINTOPIA_API_URL || "https://all-in-one-ai.fintopia.tech/openai").replace(/\/+$/, "")),
  apiStyle: "custom", apiPath: "", purpose: "language", quality: "auto", enabled: true,
  createdAt: "2026-07-21T05:28:00.000Z", updatedAt: "2026-07-21T05:28:00.000Z",
};

export function withBuiltInModels(models: ModelConfig[]): ModelConfig[] {
  return [fintopiaGptImageModel, gemini31ProModel, mockPreviewModel].reduce((items, builtInModel) => {
    const hasBuiltInModel = items.some((model) => model.id === builtInModel.id);
    return hasBuiltInModel
      ? items.map((model) => (model.id === builtInModel.id ? { ...builtInModel, ...model } : model))
      : [...items, builtInModel];
  }, models);
}

export function normalizeFintopiaGptImageModel(model: ModelConfig): ModelConfig {
  if (model.id !== fintopiaGptImageModel.id) return model;
  return {
    ...model,
    apiUrl: fintopiaGptImageModel.apiUrl,
    apiKeyEnv: model.apiKeyEnv || fintopiaGptImageModel.apiKeyEnv,
    apiVersion: "", apiStyle: "openai", apiPath: "",
    purpose: "image",
  };
}
