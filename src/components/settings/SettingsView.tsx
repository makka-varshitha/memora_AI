"use client";

import { useEffect, useState } from "react";
import {
  Activity,
  Check,
  CheckCircle2,
  Copy,
  Cpu,
  Database,
  RefreshCw,
  Save,
  XCircle,
} from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { GROQ_MODEL_OPTIONS } from "@/lib/customers";
import { useWorkspaceSettingsStore } from "@/lib/useWorkspaceStore";
import type {
  IntegrationHealthResponse,
  RecallBudget,
  WorkspaceSettings,
} from "@/types/memora";

const ENV_TEMPLATE = `GROQ_API_KEY=gsk_your_groq_api_key
GROQ_MODEL=openai/gpt-oss-120b

HINDSIGHT_API_KEY=hs_your_hindsight_cloud_key
HINDSIGHT_BASE_URL=https://api.hindsight.ai
HINDSIGHT_DEFAULT_BANK_PREFIX=memora-customer`;

export function SettingsView() {
  const [health, setHealth] = useState<IntegrationHealthResponse | null>(null);
  const [testingLive, setTestingLive] = useState(false);

  const { settings: storedSettings, updateSettings } =
    useWorkspaceSettingsStore();
  const [draftSettings, setDraftSettings] = useState<WorkspaceSettings | null>(
    null
  );
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedEnv, setCopiedEnv] = useState(false);

  const settings = draftSettings ?? storedSettings;

  const setSettings = (
    updater: (prev: WorkspaceSettings) => WorkspaceSettings
  ) => {
    setDraftSettings((prev) => updater(prev ?? storedSettings));
  };

  const handleTestLiveConnections = async () => {
    setTestingLive(true);
    try {
      const res = await fetch("/api/health?live=true");
      if (res.ok) {
        const data = (await res.json()) as IntegrationHealthResponse;
        setHealth(data);
      }
    } finally {
      setTestingLive(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: IntegrationHealthResponse | null) => {
        if (active && data) setHealth(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings(settings);
    setDraftSettings(null);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleCopyEnv = async () => {
    try {
      await navigator.clipboard.writeText(ENV_TEMPLATE);
      setCopiedEnv(true);
      setTimeout(() => setCopiedEnv(false), 2000);
    } catch {
      // Clipboard API may be unavailable in restricted contexts
    }
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Live Integration Verification */}
      <Card>
        <CardHeader
          title="Hindsight Cloud & Groq Integration Status"
          description="Verify environment variable readiness and test live API connectivity"
          action={
            <button
              type="button"
              onClick={() => void handleTestLiveConnections()}
              disabled={testingLive}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:bg-blue-300"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${testingLive ? "animate-spin" : ""}`}
              />
              {testingLive ? "Testing Connections..." : "Test Live Connections"}
            </button>
          }
        />

        <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
          {/* Hindsight Cloud Card */}
          <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
                  <Database className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Hindsight Cloud
                  </h3>
                  <p className="text-xs text-slate-500">
                    Long-term memory bank SDK
                  </p>
                </div>
              </div>
              <Badge
                variant={
                  health?.hindsight.reachable
                    ? "emerald"
                    : health?.hindsight.configured
                    ? "blue"
                    : "amber"
                }
              >
                {health?.hindsight.reachable
                  ? "Reachable"
                  : health?.hindsight.configured
                  ? "Configured"
                  : "Not Set"}
              </Badge>
            </div>

            <div className="mt-4 space-y-1.5 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                {health?.hindsight.configured ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 text-amber-600" />
                )}
                <span>{health?.hindsight.message ?? "Checking status..."}</span>
              </div>
              <p className="font-mono text-[11px] text-slate-500">
                Endpoint: {health?.hindsight.baseUrl ?? "https://api.hindsight.ai"}
              </p>
              {health?.hindsight.version ? (
                <p className="font-mono text-[11px] text-emerald-700">
                  API Version: {health.hindsight.version}
                </p>
              ) : null}
            </div>
          </div>

          {/* Groq Card */}
          <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
                  <Cpu className="h-4 w-4" />
                </div>
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Groq Inference
                  </h3>
                  <p className="text-xs text-slate-500">
                    Ultra-fast LLM completions
                  </p>
                </div>
              </div>
              <Badge
                variant={
                  health?.groq.reachable
                    ? "emerald"
                    : health?.groq.configured
                    ? "blue"
                    : "amber"
                }
              >
                {health?.groq.reachable
                  ? "Reachable"
                  : health?.groq.configured
                  ? "Configured"
                  : "Not Set"}
              </Badge>
            </div>

            <div className="mt-4 space-y-1.5 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                {health?.groq.configured ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 text-amber-600" />
                )}
                <span>{health?.groq.message ?? "Checking status..."}</span>
              </div>
              <p className="font-mono text-[11px] text-slate-500">
                Default Model:{" "}
                {health?.groq.defaultModel ?? "llama-3.3-70b-versatile"}
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* Workspace Behavior Preferences */}
      <Card>
        <CardHeader
          title="Agent & Memory Pipeline Preferences"
          description="Runtime parameters sent with support chat and Hindsight recall requests"
        />
        <form onSubmit={handleSaveSettings} className="space-y-5 p-5">
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="groq-model-select"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Groq Model
              </label>
              <select
                id="groq-model-select"
                value={settings.groqModel}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, groqModel: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                {GROQ_MODEL_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label} — {option.description}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="recall-budget-select"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Hindsight Recall Budget
              </label>
              <select
                id="recall-budget-select"
                value={settings.recallBudget}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    recallBudget: e.target.value as RecallBudget,
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              >
                <option value="low">Low — Fastest retrieval</option>
                <option value="mid">Mid — Balanced recall depth</option>
                <option value="high">High — Deep graph & temporal search</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="bank-prefix-input"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
              >
                Default Bank ID Prefix
              </label>
              <input
                id="bank-prefix-input"
                type="text"
                value={settings.bankPrefix}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    bankPrefix: e.target.value,
                  }))
                }
                className="mt-1.5 w-full rounded-xl border border-blue-200 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="flex items-center justify-between rounded-xl border border-blue-100 bg-blue-50/40 px-4 py-3">
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Auto-Retain Chat Turns
                </p>
                <p className="text-xs text-slate-500">
                  Persist resolved support turns to Hindsight Cloud
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoRetainConversations}
                onChange={(e) =>
                  setSettings((prev) => ({
                    ...prev,
                    autoRetainConversations: e.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-blue-300 text-blue-600 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="tone-prompt"
              className="block text-xs font-semibold uppercase tracking-wider text-slate-600"
            >
              Support Agent System Instructions
            </label>
            <textarea
              id="tone-prompt"
              rows={3}
              value={settings.supportTonePrompt}
              onChange={(e) =>
                setSettings((prev) => ({
                  ...prev,
                  supportTonePrompt: e.target.value,
                }))
              }
              className="mt-1.5 w-full rounded-xl border border-blue-200 bg-slate-50/50 p-3.5 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-blue-50 pt-4">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Activity className="h-3.5 w-3.5 text-blue-600" />
              <span>Preferences are stored locally in your browser.</span>
            </div>

            <div className="flex items-center gap-3">
              {savedNotice ? (
                <span className="text-xs font-semibold text-emerald-700">
                  Settings saved
                </span>
              ) : null}
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                <Save className="h-4 w-4" />
                Save Preferences
              </button>
            </div>
          </div>
        </form>
      </Card>

      {/* Server Environment Variable Guide */}
      <Card>
        <CardHeader
          title="Environment Configuration (.env.local)"
          description="API keys stay strictly server-side in Next.js API routes and are never exposed to the browser"
          action={
            <button
              type="button"
              onClick={() => void handleCopyEnv()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50"
            >
              {copiedEnv ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-600" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy Template
                </>
              )}
            </button>
          }
        />
        <div className="p-5">
          <pre className="overflow-x-auto rounded-xl border border-blue-100 bg-slate-900 p-4 font-mono text-xs leading-relaxed text-blue-100">
            {ENV_TEMPLATE}
          </pre>
          <p className="mt-3 text-xs text-slate-500">
            Create <code className="text-blue-700">.env.local</code> in the
            project root, paste the variables above with your keys, and restart
            the Next.js dev server.
          </p>
        </div>
      </Card>
    </div>
  );
}
