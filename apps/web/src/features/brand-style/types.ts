export interface BrandStyleModel {
  id: string;
  name: string;
  provider: 'fintopia' | 'mock';
  model: string;
  apiUrl?: string;
  apiKeyEnv?: string;
  apiVersion?: string;
  apiStyle?: 'azure' | 'openai' | 'custom';
  apiPath?: string;
  purpose: 'image' | 'language';
  quality?: string;
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface BrandStyleAgent {
  id: string;
  name: string;
  description: string;
  systemPrompt: string;
  defaultStylePresetId?: string;
  defaultNegativeRules: string[];
  driverModelId?: string;
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface BrandStyleMaterial {
  id: string;
  name: string;
  description: string;
  prompt: string;
  previewColor?: string;
  previewImageUrl?: string;
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface BrandStyleColorPalette {
  id: string;
  name: string;
  description: string;
  colors: string[];
  prompt: string;
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface BrandStyleShapeArchitecture {
  id: string;
  name: string;
  description: string;
  prompt: string;
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface BrandStyleOperationScenario {
  id: string;
  name: string;
  description: string;
  fixedPrompt: string;
  variablePrompt?: string;
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface BrandStyleScenarioAgent {
  id: string;
  name: string;
  trigger: string;
  description: string;
  systemPrompt: string;
  fixedPositivePrompt?: string;
  fixedNegativePrompt?: string;
  outputMode?: 'json_final_prompt' | 'prompt_sections';
  driverModelId?: string;
  version?: string;
  skillRole?: string;
  coreRules?: string[];
  outputContract?: string;
  positiveTemplate?: string;
  forbiddenRules?: string[];
  memoryPolicy?: string;
  caseReferencePolicy?: string;
  mergeWithStyleConfig?: boolean;
  builtIn?: boolean;
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface BrandStyleScenarioCase {
  id: string;
  scenarioAgentId: string;
  title: string;
  userInput: string;
  positivePrompt: string;
  negativePrompt?: string;
  tags: string[];
  rating: 'excellent' | 'good' | 'needs_work';
  notes?: string;
  imageUrl?: string;
  thumbnailUrl?: string;
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface BrandStyleStoredConfig {
  models: BrandStyleModel[];
  agents: BrandStyleAgent[];
  materials: BrandStyleMaterial[];
  colorPalettes: BrandStyleColorPalette[];
  shapeArchitectures: BrandStyleShapeArchitecture[];
  operationScenarios: BrandStyleOperationScenario[];
  scenarioAgents: BrandStyleScenarioAgent[];
  scenarioAgentCases: BrandStyleScenarioCase[];
}

export interface BrandStyleSelectionAsset {
  id: string;
  referenceLabel?: string;
  name: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  width?: number;
  height?: number;
  dataUrl?: string;
  assetDataUrl?: string;
  imageUrl?: string;
}

export interface BrandStyleGeneratedResult {
  id: string;
  taskId: string;
  imageUrl: string;
  width: number;
  height: number;
  rank: number;
  selected?: boolean;
  meta?: {
    provider?: string;
    seed?: number;
  };
}

export interface BrandStyleConversationMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  selectionAssets?: BrandStyleSelectionAsset[];
  taskId?: string;
  resultIds?: string[];
  results?: BrandStyleGeneratedResult[];
  positivePrompt?: string;
  negativePrompt?: string;
}

export interface BrandStyleConversation {
  id: string;
  memberId?: string;
  title: string;
  modelId: string;
  agentId: string;
  messages: BrandStyleConversationMessage[];
  taskIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface BrandStyleGenerationTask {
  id: string;
  status: string;
  results: BrandStyleGeneratedResult[];
  prompt?: {
    positive: string;
    negative: string;
  };
}

export interface BrandStyleSendMessagePayload {
  content: string;
  modelId: string;
  agentId: string;
  materialPresetIds: string[];
  colorPaletteId?: string;
  shapeArchitectureId?: string;
  operationScenarioId?: string;
  aspectRatio: string;
  resolution: '1k' | '2k' | '4k';
  batchSize: number;
  usePromptOrchestrator?: boolean;
  selectionAssets: BrandStyleSelectionAsset[];
}

export interface BrandStyleDebugPromptResponse {
  resolvedConfig: {
    model: { id: string; name: string; provider: string };
    styleSkill: { id: string; name: string };
    materials: Array<{ id: string; name: string }>;
    colorPalette?: { id: string; name: string } | null;
    shapeArchitecture?: { id: string; name: string } | null;
    operationScenario?: { id: string; name: string } | null;
    semanticPlan?: { id: string; name: string } | null;
    usePromptOrchestrator: boolean;
    referenceImageCount: number;
    batchSize: number;
  };
  positivePrompt: string;
  negativePrompt: string;
  removedLowPrioritySegments: Array<{
    source: string;
    reason: string;
    heading: string;
    content: string;
  }>;
  finalModelPayload: Record<string, unknown>;
  scenarioAgent?: {
    isScenarioAgentApplied: boolean;
    trigger?: string;
    agentId?: string;
    agentName?: string;
    userTheme?: string;
    promptMain?: string;
    promptNegative?: string;
    rawOutput?: string;
    error?: string;
    retrievedCases?: Array<{
      id: string;
      title: string;
      score: number;
    }>;
  } | null;
  promptOrchestratorError?: string | null;
}
