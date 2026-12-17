"use client";

import { useSyncExternalStore } from "react";
import { DEFAULT_CUSTOMERS } from "./customers";
import {
  CUSTOMERS_STORAGE_KEY,
  DEFAULT_WORKSPACE_SETTINGS,
  SETTINGS_STORAGE_KEY,
  saveCustomers,
  saveWorkspaceSettings,
} from "./storage";
import type { CustomerProfile, WorkspaceSettings } from "@/types/memora";

const STORE_EVENT = "memora-store-change";

let cachedCustomersRaw: string | null | undefined;
let cachedCustomersVal: CustomerProfile[] = DEFAULT_CUSTOMERS;

let cachedSettingsRaw: string | null | undefined;
let cachedSettingsVal: WorkspaceSettings = DEFAULT_WORKSPACE_SETTINGS;

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const handler = () => callback();
  window.addEventListener("storage", handler);
  window.addEventListener(STORE_EVENT, handler);
  return () => {
    window.removeEventListener("storage", handler);
    window.removeEventListener(STORE_EVENT, handler);
  };
}

function getCustomersSnapshot(): CustomerProfile[] {
  if (typeof window === "undefined") return DEFAULT_CUSTOMERS;
  const raw = window.localStorage.getItem(CUSTOMERS_STORAGE_KEY);
  if (raw === cachedCustomersRaw) return cachedCustomersVal;
  cachedCustomersRaw = raw;
  if (!raw) {
    cachedCustomersVal = DEFAULT_CUSTOMERS;
    return cachedCustomersVal;
  }
  try {
    const parsed = JSON.parse(raw) as CustomerProfile[];
    cachedCustomersVal =
      Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_CUSTOMERS;
  } catch {
    cachedCustomersVal = DEFAULT_CUSTOMERS;
  }
  return cachedCustomersVal;
}

function getCustomersServerSnapshot(): CustomerProfile[] {
  return DEFAULT_CUSTOMERS;
}

function getSettingsSnapshot(): WorkspaceSettings {
  if (typeof window === "undefined") return DEFAULT_WORKSPACE_SETTINGS;
  const raw = window.localStorage.getItem(SETTINGS_STORAGE_KEY);
  if (raw === cachedSettingsRaw) return cachedSettingsVal;
  cachedSettingsRaw = raw;
  if (!raw) {
    cachedSettingsVal = DEFAULT_WORKSPACE_SETTINGS;
    return cachedSettingsVal;
  }
  try {
    cachedSettingsVal = {
      ...DEFAULT_WORKSPACE_SETTINGS,
      ...(JSON.parse(raw) as Partial<WorkspaceSettings>),
    };
  } catch {
    cachedSettingsVal = DEFAULT_WORKSPACE_SETTINGS;
  }
  return cachedSettingsVal;
}

function getSettingsServerSnapshot(): WorkspaceSettings {
  return DEFAULT_WORKSPACE_SETTINGS;
}

export function useCustomersStore() {
  const customers = useSyncExternalStore(
    subscribe,
    getCustomersSnapshot,
    getCustomersServerSnapshot
  );

  const updateCustomers = (next: CustomerProfile[]) => {
    saveCustomers(next);
    window.dispatchEvent(new Event(STORE_EVENT));
  };

  return { customers, updateCustomers };
}

export function useWorkspaceSettingsStore() {
  const settings = useSyncExternalStore(
    subscribe,
    getSettingsSnapshot,
    getSettingsServerSnapshot
  );

  const updateSettings = (next: WorkspaceSettings) => {
    saveWorkspaceSettings(next);
    window.dispatchEvent(new Event(STORE_EVENT));
  };

  return { settings, updateSettings };
}
