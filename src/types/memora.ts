export type MemoryFactType = "world" | "experience" | "observation";

export type RecallBudget = "low" | "mid" | "high";

export type RecallStageStatus = "retrieved" | "empty" | "error" | "unconfigured";

export type RetainStageStatus = "retained" | "skipped" | "error" | "unconfigured";

export interface CustomerProfile {
  id: string;
  bankId: string;
  name: string;
  company: string;
  email: string;
  planTier: "Enterprise" | "Growth" | "Starter";
  accountStatus: "Active" | "Onboarding" | "Priority";
}

export interface RecalledMemoryItem {
  id: string;
  text: string;
  type: MemoryFactType | string;
  context?: string;
  occurredStart?: string;
  tags?: string[];
  score?: number;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
  bankId?: string;
  model?: string;
  recalledMemories?: RecalledMemoryItem[];
  recallStatus?: RecallStageStatus;
  recallError?: string;
  memoryRetained?: boolean;
  retainStatus?: RetainStageStatus;
  retainError?: string;
}

export interface ChatApiResponse {
  reply: string;
  model: string;
  bankId: string;
  recalledMemories: RecalledMemoryItem[];
  recallStatus: RecallStageStatus;
  recallError?: string;
  memoryRetained: boolean;
  retainStatus: RetainStageStatus;
  retainError?: string;
  hindsightConnected: boolean;
}

export interface IntegrationServiceStatus {
  configured: boolean;
  reachable?: boolean;
  message: string;
  details?: string;
}

export interface IntegrationHealthResponse {
  groq: IntegrationServiceStatus & {
    defaultModel: string;
  };
  hindsight: IntegrationServiceStatus & {
    baseUrl: string;
    version?: string;
  };
  checkedAt: string;
}

export interface WorkspaceSettings {
  groqModel: string;
  recallBudget: RecallBudget;
  autoRetainConversations: boolean;
  bankPrefix: string;
  supportTonePrompt: string;
}

export interface CustomerMemorySections {
  preferences: RecalledMemoryItem[];
  complaints: RecalledMemoryItem[];
  products: RecalledMemoryItem[];
  solutions: RecalledMemoryItem[];
  conversations: RecalledMemoryItem[];
}

export interface CustomerMemoryDashboardResponse {
  bankId: string;
  retrievedAt: string;
  lastInteractionAt: string | null;
  totalCount: number;
  retrievalStatus: "success" | "partial" | "error";
  retrievalMessage: string;
  recallWarning?: string;
  sections: CustomerMemorySections;
  allMemories: RecalledMemoryItem[];
}
