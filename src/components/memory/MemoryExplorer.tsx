"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertCircle,
  AlertTriangle,
  CalendarClock,
  Check,
  CheckCircle2,
  Copy,
  Database,
  HeartHandshake,
  MessageSquare,
  MessageSquareText,
  Package,
  PlusCircle,
  RefreshCw,
  Search,
  Sparkles,
  UserCheck,
  Wrench,
} from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { IntegrationNotice } from "@/components/ui/IntegrationNotice";
import {
  useCustomersStore,
  useWorkspaceSettingsStore,
} from "@/lib/useWorkspaceStore";
import type {
  CustomerMemoryDashboardResponse,
  IntegrationHealthResponse,
  RecalledMemoryItem,
} from "@/types/memora";

const TYPE_TABS = [
  { id: "all", label: "All Memories" },
  { id: "world", label: "World Facts" },
  { id: "experience", label: "Experiences" },
  { id: "observation", label: "Observations" },
] as const;

const RETAIN_CATEGORY_TAGS = [
  { id: "preference", label: "Preference" },
  { id: "complaint", label: "Complaint" },
  { id: "product", label: "Product / Plan" },
  { id: "solution", label: "Support Solution" },
  { id: "support-chat", label: "Conversation" },
] as const;

interface MemorySectionCardProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  items: RecalledMemoryItem[];
  emptyText: string;
  loading: boolean;
}

function MemorySectionCard({
  title,
  subtitle,
  icon,
  items,
  emptyText,
  loading,
}: MemorySectionCardProps) {
  return (
    <Card className="flex flex-col">
      <CardHeader
        title={title}
        description={subtitle}
        action={
          <div className="flex items-center gap-2">
            <Badge variant={items.length > 0 ? "blue" : "slate"}>
              {items.length}
            </Badge>
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
              {icon}
            </div>
          </div>
        }
      />
      <div className="flex-1 p-4 sm:p-5">
        {loading && items.length === 0 ? (
          <div className="space-y-2.5">
            <div className="h-14 animate-pulse rounded-xl bg-blue-50/70" />
            <div className="h-14 animate-pulse rounded-xl bg-blue-50/50" />
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-xl border border-dashed border-blue-200 bg-blue-50/20 px-4 py-6 text-center text-xs leading-relaxed text-slate-500">
            {emptyText}
          </div>
        ) : (
          <div className="space-y-2.5">
            {items.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-blue-100 bg-white p-3.5 transition hover:border-blue-200 hover:bg-blue-50/20"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge variant="blue">{item.type}</Badge>
                  {item.occurredStart ? (
                    <span className="text-[11px] text-slate-400">
                      {new Date(item.occurredStart).toLocaleString()}
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap">
                  {item.text}
                </p>
                {item.context ? (
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    Context: {item.context}
                  </p>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}

export function MemoryExplorer() {
  const searchParams = useSearchParams();
  const initialBankId = searchParams.get("bankId");

  const { customers } = useCustomersStore();
  const { settings } = useWorkspaceSettingsStore();
  const [bankIdOverride, setBankIdOverride] = useState<string | null>(null);
  const [health, setHealth] = useState<IntegrationHealthResponse | null>(null);

  const bankId =
    bankIdOverride ??
    initialBankId ??
    customers[0]?.bankId ??
    "memora-customer-acme-01";

  // Customer search state
  const [customerSearch, setCustomerSearch] = useState("");
  const [copiedBankId, setCopiedBankId] = useState(false);

  // Dashboard memory state (actual Hindsight data)
  const [dashboardData, setDashboardData] =
    useState<CustomerMemoryDashboardResponse | null>(null);
  const [loadingMemories, setLoadingMemories] = useState(false);
  const [memoryError, setMemoryError] = useState<string | null>(null);

  // Raw explorer + semantic recall state
  const [activeType, setActiveType] =
    useState<(typeof TYPE_TABS)[number]["id"]>("all");
  const [recallQuery, setRecallQuery] = useState("");
  const [recallOverrideItems, setRecallOverrideItems] = useState<
    RecalledMemoryItem[] | null
  >(null);
  const [recallSuccessAt, setRecallSuccessAt] = useState<string | null>(null);

  // Retain & Reflect state
  const [newFact, setNewFact] = useState("");
  const [newCategoryTag, setNewCategoryTag] =
    useState<(typeof RETAIN_CATEGORY_TAGS)[number]["id"]>("preference");
  const [newContext, setNewContext] = useState("Customer memory dashboard note");
  const [retaining, setRetaining] = useState(false);
  const [retainSuccess, setRetainSuccess] = useState<string | null>(null);

  const [reflectQuery, setReflectQuery] = useState(
    "Summarize this customer's preferences, complaints, purchased products, and support history."
  );
  const [reflecting, setReflecting] = useState(false);
  const [reflectionOutput, setReflectionOutput] = useState<string | null>(null);

  const activeCustomer = useMemo(
    () => customers.find((c) => c.bankId === bankId),
    [customers, bankId]
  );

  const filteredCustomers = useMemo(() => {
    const q = customerSearch.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.company.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.bankId.toLowerCase().includes(q)
    );
  }, [customers, customerSearch]);

  const fetchCustomerDashboard = useCallback(
    async (targetBankId: string, budget: string) => {
      if (!targetBankId) return;
      setLoadingMemories(true);
      setMemoryError(null);
      setRecallOverrideItems(null);
      setRecallSuccessAt(null);

      try {
        const params = new URLSearchParams({
          bankId: targetBankId,
          budget,
        });
        const res = await fetch(`/api/memory/dashboard?${params.toString()}`);
        const data = (await res.json()) as Partial<CustomerMemoryDashboardResponse> & {
          error?: string;
        };

        if (!res.ok) {
          setDashboardData(null);
          setMemoryError(
            data.error || "Unable to retrieve customer memories from Hindsight."
          );
          return;
        }

        setDashboardData(data as CustomerMemoryDashboardResponse);
      } catch (err) {
        setDashboardData(null);
        setMemoryError(
          err instanceof Error
            ? err.message
            : "Network error while fetching Hindsight memory dashboard."
        );
      } finally {
        setLoadingMemories(false);
      }
    },
    []
  );

  useEffect(() => {
    let active = true;
    fetch("/api/health")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: IntegrationHealthResponse | null) => {
        if (!active || !data) return;
        setHealth(data);
        if (data.hindsight.configured) {
          void fetchCustomerDashboard(bankId, settings.recallBudget);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [bankId, settings.recallBudget, fetchCustomerDashboard]);

  const handleSelectCustomer = (nextBankId: string) => {
    setBankIdOverride(nextBankId);
    setReflectionOutput(null);
    setRetainSuccess(null);
    setRecallQuery("");
    setRecallOverrideItems(null);
    setRecallSuccessAt(null);
  };

  const handleCustomerSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = customerSearch.trim();
    if (!trimmed) return;

    if (filteredCustomers.length > 0) {
      handleSelectCustomer(filteredCustomers[0].bankId);
    } else {
      // Allow querying any arbitrary Hindsight Customer ID directly
      handleSelectCustomer(trimmed);
    }
  };

  const handleRecallSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankId) return;
    if (!recallQuery.trim()) {
      setRecallOverrideItems(null);
      setRecallSuccessAt(null);
      await fetchCustomerDashboard(bankId, settings.recallBudget);
      return;
    }

    setLoadingMemories(true);
    setMemoryError(null);

    try {
      const res = await fetch("/api/memory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "recall",
          bankId,
          query: recallQuery.trim(),
          budget: settings.recallBudget,
        }),
      });
      const data = (await res.json()) as {
        items?: RecalledMemoryItem[];
        error?: string;
      };
      if (!res.ok) {
        setMemoryError(data.error || "Hindsight recall query failed.");
        return;
      }
      setRecallOverrideItems(data.items ?? []);
      setRecallSuccessAt(new Date().toISOString());
    } catch (err) {
      setMemoryError(
        err instanceof Error ? err.message : "Network error during recall."
      );
    } finally {
      setLoadingMemories(false);
    }
  };

  const handleRetainFact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankId || !newFact.trim() || retaining) return;

    setRetaining(true);
    setRetainSuccess(null);
    setMemoryError(null);

    try {
      const res = await fetch("/api/memory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "retain",
          bankId,
          content: newFact.trim(),
          context: newContext.trim() || undefined,
          tags: [newCategoryTag],
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setMemoryError(data.error || "Failed to retain memory.");
        return;
      }

      setNewFact("");
      setRetainSuccess("Memory retained to Hindsight Cloud.");
      await fetchCustomerDashboard(bankId, settings.recallBudget);
    } catch (err) {
      setMemoryError(
        err instanceof Error ? err.message : "Network error during retain."
      );
    } finally {
      setRetaining(false);
    }
  };

  const handleReflect = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankId || !reflectQuery.trim() || reflecting) return;

    setReflecting(true);
    setReflectionOutput(null);
    setMemoryError(null);

    try {
      const res = await fetch("/api/memory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "reflect",
          bankId,
          query: reflectQuery.trim(),
          budget: settings.recallBudget,
        }),
      });
      const data = (await res.json()) as { text?: string; error?: string };
      if (!res.ok) {
        setMemoryError(data.error || "Reflect operation failed.");
        return;
      }
      setReflectionOutput(data.text ?? "");
    } catch (err) {
      setMemoryError(
        err instanceof Error ? err.message : "Network error during reflect."
      );
    } finally {
      setReflecting(false);
    }
  };

  const handleCopyBankId = async () => {
    try {
      await navigator.clipboard.writeText(bankId);
      setCopiedBankId(true);
      setTimeout(() => setCopiedBankId(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const rawMemories = useMemo(() => {
    const base = recallOverrideItems ?? dashboardData?.allMemories ?? [];
    if (activeType === "all") return base;
    return base.filter((item) => item.type === activeType);
  }, [recallOverrideItems, dashboardData, activeType]);

  const sections = dashboardData?.sections ?? {
    preferences: [],
    complaints: [],
    products: [],
    solutions: [],
    conversations: [],
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <IntegrationNotice health={health} requireHindsight />

      {/* Customer Search & Active Customer Profile Header */}
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-5 py-5 text-white sm:px-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="flex items-start gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white backdrop-blur-xs">
                <UserCheck className="h-6 w-6" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-xl font-bold tracking-tight">
                    {activeCustomer ? activeCustomer.name : bankId}
                  </h2>
                  {activeCustomer ? (
                    <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold text-white">
                      {activeCustomer.planTier}
                    </span>
                  ) : (
                    <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold text-white">
                      Custom Bank ID
                    </span>
                  )}
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-blue-100">
                  <span>Customer ID:</span>
                  <code className="rounded bg-blue-900/50 px-2 py-0.5 font-mono text-white">
                    {bankId}
                  </code>
                  <button
                    type="button"
                    onClick={() => void handleCopyBankId()}
                    className="inline-flex items-center gap-1 rounded bg-white/15 px-2 py-0.5 text-[11px] font-medium text-white hover:bg-white/25"
                  >
                    {copiedBankId ? (
                      <>
                        <Check className="h-3 w-3" />
                        Copied
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" />
                        Copy ID
                      </>
                    )}
                  </button>
                  {activeCustomer ? (
                    <span>
                      · {activeCustomer.company} · {activeCustomer.email}
                    </span>
                  ) : null}
                </div>

                <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-2.5 py-1 text-xs text-blue-50">
                  <CalendarClock className="h-3.5 w-3.5 text-blue-200" />
                  <span>
                    Last Interaction:{" "}
                    <strong className="font-semibold text-white">
                      {dashboardData?.lastInteractionAt
                        ? new Date(
                            dashboardData.lastInteractionAt
                          ).toLocaleString()
                        : "No interactions recorded yet"}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={loadingMemories}
                onClick={() =>
                  void fetchCustomerDashboard(bankId, settings.recallBudget)
                }
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2 text-sm font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50 disabled:opacity-60"
              >
                <RefreshCw
                  className={`h-4 w-4 ${loadingMemories ? "animate-spin" : ""}`}
                />
                Refresh Memory
              </button>

              <Link
                href={`/chat?bankId=${encodeURIComponent(bankId)}`}
                className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/20"
              >
                <MessageSquare className="h-4 w-4" />
                Open AI Chat
              </Link>
            </div>
          </div>
        </div>

        {/* Customer Search + Customer Switcher */}
        <div className="space-y-3 bg-white p-5">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Search Customer by Name / Company / ID */}
            <form onSubmit={handleCustomerSearchSubmit} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={customerSearch}
                  onChange={(e) => setCustomerSearch(e.target.value)}
                  placeholder="Search customer by name, company, email, or enter a custom Customer ID..."
                  className="w-full rounded-xl border border-blue-200 bg-slate-50/50 py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Load
              </button>
            </form>

            {/* Quick Customer Dropdown */}
            <div className="flex items-center gap-2">
              <label
                htmlFor="memory-bank-select"
                className="shrink-0 text-xs font-semibold uppercase tracking-wider text-slate-500"
              >
                Directory
              </label>
              <select
                id="memory-bank-select"
                value={bankId}
                onChange={(e) => handleSelectCustomer(e.target.value)}
                className="w-full rounded-xl border border-blue-200 bg-blue-50/30 px-3.5 py-2.5 text-sm font-medium text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              >
                {customers.map((c) => (
                  <option key={c.id} value={c.bankId}>
                    {c.name} — {c.company} ({c.bankId})
                  </option>
                ))}
                {!customers.some((c) => c.bankId === bankId) && bankId ? (
                  <option value={bankId}>Custom ID: {bankId}</option>
                ) : null}
              </select>
            </div>
          </div>

          {/* Search Matches Pills */}
          {customerSearch.trim() ? (
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
              <span className="font-medium text-slate-500">Matches:</span>
              {filteredCustomers.length > 0 ? (
                filteredCustomers.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => handleSelectCustomer(c.bankId)}
                    className={`rounded-full px-3 py-1 font-medium transition ${
                      c.bankId === bankId
                        ? "bg-blue-600 text-white"
                        : "bg-blue-50 text-blue-700 hover:bg-blue-100"
                    }`}
                  >
                    {c.name} ({c.company})
                  </button>
                ))
              ) : (
                <button
                  type="button"
                  onClick={() => handleSelectCustomer(customerSearch.trim())}
                  className="rounded-full bg-blue-50 px-3 py-1 font-medium text-blue-700 hover:bg-blue-100"
                >
                  Load Hindsight Bank &ldquo;{customerSearch.trim()}&rdquo;
                </button>
              )}
            </div>
          ) : null}
        </div>
      </Card>

      {/* Memory Retrieval Status Indicator (Requirement 10) */}
      {loadingMemories ? (
        <div className="flex items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-sm text-blue-900">
          <div className="flex items-center gap-2.5">
            <RefreshCw className="h-4 w-4 animate-spin text-blue-600" />
            <span>
              Fetching actual memory data from Hindsight Cloud for{" "}
              <code className="font-mono text-xs">{bankId}</code>...
            </span>
          </div>
        </div>
      ) : dashboardData ? (
        <div
          className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            dashboardData.retrievalStatus === "success"
              ? "border-emerald-200 bg-emerald-50/70 text-emerald-900"
              : "border-amber-200 bg-amber-50/80 text-amber-900"
          }`}
        >
          <div className="flex items-center gap-2.5">
            {dashboardData.retrievalStatus === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
            )}
            <div>
              <span className="font-semibold">
                {dashboardData.retrievalStatus === "success"
                  ? "Memory Retrieved Successfully"
                  : "Hindsight Bank Queried (Recall Limited)"}
              </span>
              <span className="mx-2 text-slate-400">·</span>
              <span className="text-xs sm:text-sm">
                {dashboardData.retrievalMessage}
              </span>
            </div>
          </div>

          <span className="text-xs font-medium opacity-80">
            Retrieved at{" "}
            {new Date(dashboardData.retrievedAt).toLocaleTimeString()}
          </span>
        </div>
      ) : null}

      {recallSuccessAt ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs text-blue-900">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <CheckCircle2 className="h-3.5 w-3.5 text-blue-600" />
            Hindsight semantic recall retrieved{" "}
            {recallOverrideItems?.length ?? 0} matching memories at{" "}
            {new Date(recallSuccessAt).toLocaleTimeString()}.
          </span>
          <button
            type="button"
            onClick={() => {
              setRecallQuery("");
              setRecallOverrideItems(null);
              setRecallSuccessAt(null);
            }}
            className="font-semibold text-blue-700 hover:underline"
          >
            Clear Recall Filter
          </button>
        </div>
      ) : null}

      {memoryError ? (
        <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
          <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
          <span>{memoryError}</span>
        </div>
      ) : null}

      {/* Summary Counts Strip */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500">Preferences</p>
          <p className="mt-1.5 text-2xl font-bold text-blue-700">
            {sections.preferences.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500">Complaints</p>
          <p className="mt-1.5 text-2xl font-bold text-blue-700">
            {sections.complaints.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500">Products</p>
          <p className="mt-1.5 text-2xl font-bold text-blue-700">
            {sections.products.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500">Solutions</p>
          <p className="mt-1.5 text-2xl font-bold text-blue-700">
            {sections.solutions.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500">Conversations</p>
          <p className="mt-1.5 text-2xl font-bold text-blue-700">
            {sections.conversations.length}
          </p>
        </Card>
        <Card className="p-4">
          <p className="text-xs font-semibold text-slate-500">
            Last Interaction
          </p>
          <p className="mt-1.5 text-sm font-bold text-slate-900">
            {dashboardData?.lastInteractionAt
              ? new Date(dashboardData.lastInteractionAt).toLocaleDateString()
              : "None yet"}
          </p>
          {dashboardData?.lastInteractionAt ? (
            <p className="mt-0.5 text-[11px] text-slate-500">
              {new Date(dashboardData.lastInteractionAt).toLocaleTimeString()}
            </p>
          ) : null}
        </Card>
      </section>

      {/* 5 Structured Customer Memory Cards (Requirements 2–6) */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <MemorySectionCard
          title="Remembered Customer Preferences"
          subtitle="Communication channels, timezones, and account preferences from Hindsight"
          icon={<HeartHandshake className="h-4 w-4" />}
          items={sections.preferences}
          loading={loadingMemories}
          emptyText="No customer preferences retrieved from Hindsight for this customer yet."
        />

        <MemorySectionCard
          title="Previous Customer Complaints"
          subtitle="Reported issues, bugs, outages, and escalated tickets"
          icon={<AlertCircle className="h-4 w-4" />}
          items={sections.complaints}
          loading={loadingMemories}
          emptyText="No previous complaints retrieved from Hindsight for this customer yet."
        />

        <MemorySectionCard
          title="Purchased Product Details"
          subtitle="Plans, subscriptions, licenses, and product context remembered by Hindsight"
          icon={<Package className="h-4 w-4" />}
          items={sections.products}
          loading={loadingMemories}
          emptyText="No purchased product details retrieved from Hindsight for this customer yet."
        />

        <MemorySectionCard
          title="Previous Support Solutions"
          subtitle="Verified resolutions, workarounds, and configuration steps"
          icon={<Wrench className="h-4 w-4" />}
          items={sections.solutions}
          loading={loadingMemories}
          emptyText="No previous support solutions retrieved from Hindsight for this customer yet."
        />
      </section>

      {/* Recent Conversation History (Requirement 6) */}
      <MemorySectionCard
        title="Recent Conversation History"
        subtitle="Past customer support dialogue turns stored in this customer's Hindsight bank"
        icon={<MessageSquareText className="h-4 w-4" />}
        items={sections.conversations}
        loading={loadingMemories}
        emptyText="No recent conversation history retrieved from Hindsight for this customer yet."
      />

      {/* Semantic Recall Explorer + Retain & Reflect Tools */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <Card>
            <CardHeader
              title="All Raw Hindsight Memory Units"
              description="Filter all retrieved memory units by layer or run a targeted semantic recall query"
              action={<Badge variant="blue">{rawMemories.length} items</Badge>}
            />
            <div className="space-y-4 p-5">
              <form
                onSubmit={handleRecallSearch}
                className="flex flex-col gap-2 sm:flex-row"
              >
                <div className="relative flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={recallQuery}
                    onChange={(e) => setRecallQuery(e.target.value)}
                    placeholder="Run Hindsight recall query (e.g., SSO setup or billing preferences)..."
                    className="w-full rounded-xl border border-blue-200 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={loadingMemories}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:bg-blue-300"
                >
                  <Search className="h-4 w-4" />
                  Recall
                </button>
              </form>

              <div className="flex flex-wrap gap-2">
                {TYPE_TABS.map((tab) => {
                  const active = activeType === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveType(tab.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                        active
                          ? "bg-blue-600 text-white"
                          : "bg-blue-50 text-blue-700 hover:bg-blue-100"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {rawMemories.length === 0 ? (
                <EmptyState
                  icon={<Database className="h-6 w-6" />}
                  title={
                    health?.hindsight.configured
                      ? "No raw memories stored in this bank yet"
                      : "Connect Hindsight Cloud to View Memories"
                  }
                  description={
                    health?.hindsight.configured
                      ? "Once Hindsight Cloud retains customer conversations or facts for this Customer ID, they will appear here."
                      : "Add HINDSIGHT_API_KEY to .env.local to retrieve memories from Hindsight Cloud."
                  }
                />
              ) : (
                <div className="space-y-3">
                  {rawMemories.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-blue-100 bg-white p-4 transition hover:border-blue-200 hover:bg-blue-50/20"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge variant="blue">{item.type}</Badge>
                        {item.occurredStart ? (
                          <span className="text-xs text-slate-400">
                            {new Date(item.occurredStart).toLocaleString()}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-2.5 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap">
                        {item.text}
                      </p>
                      {item.context ? (
                        <p className="mt-2 text-xs text-slate-500">
                          Source context: {item.context}
                        </p>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Right Column: Retain & Reflect */}
        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Retain Customer Fact"
              description="Store a preference, complaint, product detail, or solution in Hindsight"
            />
            <form onSubmit={handleRetainFact} className="space-y-3 p-5">
              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Category Tag
                </label>
                <select
                  value={newCategoryTag}
                  onChange={(e) =>
                    setNewCategoryTag(
                      e.target.value as (typeof RETAIN_CATEGORY_TAGS)[number]["id"]
                    )
                  }
                  className="mt-1.5 w-full rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                >
                  {RETAIN_CATEGORY_TAGS.map((tag) => (
                    <option key={tag.id} value={tag.id}>
                      {tag.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Memory Content
                </label>
                <textarea
                  rows={3}
                  required
                  value={newFact}
                  onChange={(e) => setNewFact(e.target.value)}
                  placeholder="e.g., Purchased Enterprise Annual Plan; prefers email updates."
                  className="mt-1.5 w-full rounded-xl border border-blue-200 bg-slate-50/60 p-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600">
                  Context Label
                </label>
                <input
                  type="text"
                  value={newContext}
                  onChange={(e) => setNewContext(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
                />
              </div>

              {retainSuccess ? (
                <p className="text-xs font-medium text-emerald-700">
                  {retainSuccess}
                </p>
              ) : null}

              <button
                type="submit"
                disabled={retaining || !newFact.trim()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:bg-blue-300"
              >
                <PlusCircle className="h-4 w-4" />
                {retaining ? "Retaining..." : "Retain to Hindsight"}
              </button>
            </form>
          </Card>

          <Card>
            <CardHeader
              title="Reflect on Customer Bank"
              description="Ask Hindsight to synthesize accumulated facts and observations"
            />
            <form onSubmit={handleReflect} className="space-y-3 p-5">
              <textarea
                rows={3}
                value={reflectQuery}
                onChange={(e) => setReflectQuery(e.target.value)}
                className="w-full rounded-xl border border-blue-200 bg-slate-50/60 p-3 text-sm text-slate-900 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={reflecting || !reflectQuery.trim()}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 transition hover:bg-blue-100 disabled:opacity-50"
              >
                <Sparkles className="h-4 w-4" />
                {reflecting ? "Synthesizing..." : "Run Hindsight Reflect"}
              </button>

              {reflectionOutput ? (
                <div className="mt-3 rounded-xl border border-blue-100 bg-blue-50/40 p-3.5 text-xs leading-relaxed text-slate-800 whitespace-pre-wrap">
                  {reflectionOutput}
                </div>
              ) : null}
            </form>
          </Card>
        </div>
      </div>
    </div>
  );
}
