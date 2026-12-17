import { DEFAULT_CUSTOMERS } from "./customers";
import type { CustomerProfile, WorkspaceSettings } from "@/types/memora";

export const SETTINGS_STORAGE_KEY = "memora_workspace_settings_v1";
export const CUSTOMERS_STORAGE_KEY = "memora_customers_v1";

export const DEFAULT_WORKSPACE_SETTINGS: WorkspaceSettings = {
  groqModel: "openai/gpt-oss-120b",
  recallBudget: "mid",
  autoRetainConversations: true,
  bankPrefix: "memora-customer",
  supportTonePrompt:
    "You are Memora AI, an intelligent, empathetic, and precise customer support agent. Use verified long-term customer memory context when provided, and never fabricate account details.",
};

export function loadWorkspaceSettings(): WorkspaceSettings {
  if (typeof window === "undefined") return DEFAULT_WORKSPACE_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_WORKSPACE_SETTINGS;
    return {
      ...DEFAULT_WORKSPACE_SETTINGS,
      ...(JSON.parse(raw) as Partial<WorkspaceSettings>),
    };
  } catch {
    return DEFAULT_WORKSPACE_SETTINGS;
  }
}

export function saveWorkspaceSettings(settings: WorkspaceSettings): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export function loadCustomers(): CustomerProfile[] {
  if (typeof window === "undefined") return DEFAULT_CUSTOMERS;
  try {
    const raw = window.localStorage.getItem(CUSTOMERS_STORAGE_KEY);
    if (!raw) return DEFAULT_CUSTOMERS;
    const parsed = JSON.parse(raw) as CustomerProfile[];
    return Array.isArray(parsed) && parsed.length > 0
      ? parsed
      : DEFAULT_CUSTOMERS;
  } catch {
    return DEFAULT_CUSTOMERS;
  }
}

export function saveCustomers(customers: CustomerProfile[]): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(CUSTOMERS_STORAGE_KEY, JSON.stringify(customers));
}
