"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  Bot,
  BrainCircuit,
  CheckCircle2,
  Database,
  Loader2,
  PanelRightClose,
  PanelRightOpen,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  User,
  UserPlus,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { EmptyState } from "@/components/ui/EmptyState";
import { IntegrationNotice } from "@/components/ui/IntegrationNotice";
import { GROQ_MODEL_OPTIONS } from "@/lib/customers";
import {
  useCustomersStore,
  useWorkspaceSettingsStore,
} from "@/lib/useWorkspaceStore";
import type {
  ChatApiResponse,
  ChatMessage,
  CustomerProfile,
  IntegrationHealthResponse,
  RecalledMemoryItem,
} from "@/types/memora";

export function ChatWorkspace() {
  const searchParams = useSearchParams();
  const initialBankId = searchParams.get("bankId");

  const { customers, updateCustomers } = useCustomersStore();
  const { settings } = useWorkspaceSettingsStore();
  const [selectedBankOverride, setSelectedBankOverride] = useState<
    string | null
  >(null);
  const [health, setHealth] = useState<IntegrationHealthResponse | null>(null);

  // Separate conversation threads and recalled memories per customer ID (bankId)
  const [threadsByBank, setThreadsByBank] = useState<
    Record<string, ChatMessage[]>
  >({});
  const [memoriesByBank, setMemoriesByBank] = useState<
    Record<string, RecalledMemoryItem[]>
  >({});

  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorBanner, setErrorBanner] = useState<string | null>(null);
  const [lastFailedMessage, setLastFailedMessage] = useState<string | null>(
    null
  );
  const [showContextPanel, setShowContextPanel] = useState(true);

  // Inline custom customer ID creator
  const [showNewCustomer, setShowNewCustomer] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState("");
  const [newCustomerCompany, setNewCustomerCompany] = useState("");

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const selectedBankId =
    selectedBankOverride ?? initialBankId ?? customers[0]?.bankId ?? "";

  const messages = useMemo(
    () => threadsByBank[selectedBankId] ?? [],
    [threadsByBank, selectedBankId]
  );
  const activeMemories = memoriesByBank[selectedBankId] ?? [];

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

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending]);

  const activeCustomer = customers.find((c) => c.bankId === selectedBankId);

  const handleCustomerChange = (bankId: string) => {
    setSelectedBankOverride(bankId);
    setErrorBanner(null);
    setLastFailedMessage(null);
  };

  const handleCreateCustomerId = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = newCustomerName.trim();
    if (!trimmedName) return;

    const slug = trimmedName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const prefix = settings.bankPrefix || "memora-customer";
    const bankId = `${prefix}-${slug}-${Date.now().toString().slice(-4)}`;

    const created: CustomerProfile = {
      id: String(Date.now()),
      bankId,
      name: trimmedName,
      company: newCustomerCompany.trim() || "Individual Account",
      email: `${slug}@customer.example`,
      planTier: "Growth",
      accountStatus: "Active",
    };

    updateCustomers([created, ...customers]);
    setSelectedBankOverride(bankId);
    setNewCustomerName("");
    setNewCustomerCompany("");
    setShowNewCustomer(false);
    setErrorBanner(null);
  };

  const sendMessageText = async (messageText: string, appendUserMsg: boolean) => {
    const trimmed = messageText.trim();
    if (!trimmed || isSending || !selectedBankId) return;

    setErrorBanner(null);
    setLastFailedMessage(null);

    const existingThread = threadsByBank[selectedBankId] ?? [];
    const historySource =
      !appendUserMsg &&
      existingThread.length > 0 &&
      existingThread[existingThread.length - 1].role === "user" &&
      existingThread[existingThread.length - 1].content === trimmed
        ? existingThread.slice(0, -1)
        : existingThread;

    const priorHistory = historySource.map((m) => ({
      role: m.role,
      content: m.content,
    }));

    if (appendUserMsg) {
      const userMessage: ChatMessage = {
        id: `user-${Date.now()}`,
        role: "user",
        content: trimmed,
        timestamp: new Date().toISOString(),
        bankId: selectedBankId,
      };
      setThreadsByBank((prev) => ({
        ...prev,
        [selectedBankId]: [...(prev[selectedBankId] ?? []), userMessage],
      }));
      setInput("");
    }

    setIsSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bankId: selectedBankId,
          customerLabel: activeCustomer
            ? `${activeCustomer.name} (${activeCustomer.company}, ${activeCustomer.planTier})`
            : selectedBankId,
          message: trimmed,
          history: priorHistory,
          model: settings.groqModel,
          recallBudget: settings.recallBudget,
          autoRetain: settings.autoRetainConversations,
          systemTonePrompt: settings.supportTonePrompt,
        }),
      });

      const data = (await response.json()) as Partial<ChatApiResponse> & {
        error?: string;
      };

      if (!response.ok) {
        setErrorBanner(
          data.error || `Request failed with status ${response.status}.`
        );
        setLastFailedMessage(trimmed);
        return;
      }

      const recalled = data.recalledMemories ?? [];
      const assistantMessage: ChatMessage = {
        id: `assistant-${Date.now()}`,
        role: "assistant",
        content: data.reply ?? "",
        timestamp: new Date().toISOString(),
        bankId: selectedBankId,
        model: data.model,
        recalledMemories: recalled,
        recallStatus: data.recallStatus,
        recallError: data.recallError,
        memoryRetained: data.memoryRetained,
        retainStatus: data.retainStatus,
        retainError: data.retainError,
      };

      setThreadsByBank((prev) => ({
        ...prev,
        [selectedBankId]: [...(prev[selectedBankId] ?? []), assistantMessage],
      }));
      setMemoriesByBank((prev) => ({
        ...prev,
        [selectedBankId]: recalled,
      }));
    } catch (err) {
      setErrorBanner(
        err instanceof Error
          ? err.message
          : "Network error while contacting /api/chat."
      );
      setLastFailedMessage(trimmed);
    } finally {
      setIsSending(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendMessageText(input, true);
  };

  const latestAssistantMsg = [...messages]
    .reverse()
    .find((m) => m.role === "assistant");

  return (
    <div className="mx-auto flex h-[calc(100vh-8rem)] max-w-7xl flex-col gap-4">
      <IntegrationNotice health={health} requireGroq requireHindsight />

      <div className="flex min-h-0 flex-1 flex-col gap-4 xl:flex-row">
        {/* Main Chat Surface */}
        <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
          {/* Chat Toolbar */}
          <div className="border-b border-blue-100 bg-white px-4 py-3 sm:px-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex items-center gap-2">
                  <label
                    htmlFor="chat-customer-select"
                    className="text-xs font-semibold uppercase tracking-wider text-slate-500"
                  >
                    Customer
                  </label>
                  <select
                    id="chat-customer-select"
                    value={selectedBankId}
                    onChange={(e) => handleCustomerChange(e.target.value)}
                    className="rounded-lg border border-blue-200 bg-blue-50/40 px-3 py-1.5 text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none"
                  >
                    {customers.map((customer) => (
                      <option key={customer.id} value={customer.bankId}>
                        {customer.name} — {customer.company}
                      </option>
                    ))}
                    {!customers.some((c) => c.bankId === selectedBankId) &&
                    selectedBankId ? (
                      <option value={selectedBankId}>{selectedBankId}</option>
                    ) : null}
                  </select>
                </div>

                <button
                  type="button"
                  onClick={() => setShowNewCustomer((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50"
                >
                  <UserPlus className="h-3.5 w-3.5" />
                  New ID
                </button>

                <Badge variant="blue">
                  {GROQ_MODEL_OPTIONS.find((m) => m.id === settings.groqModel)
                    ?.label ?? settings.groqModel}
                </Badge>
              </div>

              <div className="flex items-center gap-2">
                {messages.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setThreadsByBank((prev) => ({
                        ...prev,
                        [selectedBankId]: [],
                      }));
                      setMemoriesByBank((prev) => ({
                        ...prev,
                        [selectedBankId]: [],
                      }));
                      setErrorBanner(null);
                      setLastFailedMessage(null);
                    }}
                    title="Clear short-term chat window while keeping Hindsight long-term memory"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-blue-100 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-blue-50 hover:text-blue-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    New Session
                  </button>
                ) : null}

                <button
                  type="button"
                  onClick={() => setShowContextPanel((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50"
                >
                  {showContextPanel ? (
                    <>
                      <PanelRightClose className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Hide Memory</span>
                    </>
                  ) : (
                    <>
                      <PanelRightOpen className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Show Memory</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Isolated Customer Bank Bar + Memory Indicator */}
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-blue-50 pt-2.5 text-xs">
              <div className="flex items-center gap-2 text-slate-500">
                <span>Customer Bank ID:</span>
                <code className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-medium text-blue-700">
                  {selectedBankId || "none"}
                </code>
              </div>

              {latestAssistantMsg ? (
                latestAssistantMsg.recallStatus === "retrieved" ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    <Sparkles className="h-3 w-3" />
                    Previous Memories Retrieved (
                    {latestAssistantMsg.recalledMemories?.length ?? 0})
                  </span>
                ) : latestAssistantMsg.recallStatus === "error" ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-medium text-amber-800 ring-1 ring-amber-200">
                    <AlertTriangle className="h-3 w-3" />
                    Hindsight Recall Unavailable
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                    No Prior Memories Matched
                  </span>
                )
              ) : null}
            </div>

            {/* Inline New Customer ID Form */}
            {showNewCustomer ? (
              <form
                onSubmit={handleCreateCustomerId}
                className="mt-3 flex flex-wrap items-center gap-2 rounded-xl border border-blue-100 bg-blue-50/40 p-3"
              >
                <input
                  type="text"
                  required
                  value={newCustomerName}
                  onChange={(e) => setNewCustomerName(e.target.value)}
                  placeholder="Customer full name"
                  className="min-w-[160px] flex-1 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
                <input
                  type="text"
                  value={newCustomerCompany}
                  onChange={(e) => setNewCustomerCompany(e.target.value)}
                  placeholder="Company (optional)"
                  className="min-w-[140px] flex-1 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs text-slate-900 focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Create Customer ID
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewCustomer(false)}
                  className="rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  Cancel
                </button>
              </form>
            ) : null}
          </div>

          {/* Messages Stream */}
          <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/50 p-4 sm:p-6">
            {messages.length === 0 && !isSending ? (
              <EmptyState
                icon={<BrainCircuit className="h-6 w-6" />}
                title="Ready for Live Memory-Backed Support"
                description={`Messages sent for ${
                  activeCustomer ? activeCustomer.name : selectedBankId
                } will query Hindsight Cloud (bank: ${selectedBankId}) for previous conversations, generate a personalized Groq response, and retain the new exchange.`}
              />
            ) : (
              messages.map((msg) => {
                const isUser = msg.role === "user";
                const recalledCount = msg.recalledMemories?.length ?? 0;

                return (
                  <div
                    key={msg.id}
                    className={`flex items-start gap-3 ${
                      isUser ? "justify-end" : "justify-start"
                    }`}
                  >
                    {!isUser ? (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                        <Bot className="h-4 w-4" />
                      </div>
                    ) : null}

                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[75%] ${
                        isUser
                          ? "bg-blue-600 text-white shadow-sm shadow-blue-600/15"
                          : "border border-blue-100 bg-white text-slate-800 shadow-sm"
                      }`}
                    >
                      {/* Memory Indicator inside Assistant Turn */}
                      {!isUser && msg.recallStatus === "retrieved" ? (
                        <button
                          type="button"
                          onClick={() => {
                            setMemoriesByBank((prev) => ({
                              ...prev,
                              [selectedBankId]: msg.recalledMemories ?? [],
                            }));
                            setShowContextPanel(true);
                          }}
                          className="mb-2.5 flex w-full items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-left text-xs font-medium text-blue-800 transition hover:bg-blue-100"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Sparkles className="h-3.5 w-3.5 text-blue-600" />
                            Personalized with {recalledCount}{" "}
                            {recalledCount === 1 ? "memory" : "memories"} from
                            Hindsight
                          </span>
                          <span className="text-[11px] font-semibold text-blue-600">
                            Inspect
                          </span>
                        </button>
                      ) : null}

                      {!isUser && msg.recallStatus === "error" && msg.recallError ? (
                        <div className="mb-2.5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600" />
                          <span>
                            Hindsight recall error: {msg.recallError}
                          </span>
                        </div>
                      ) : null}

                      <p className="whitespace-pre-wrap">{msg.content}</p>

                      {!isUser ? (
                        <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-blue-50 pt-2 text-[11px] text-slate-500">
                          {msg.model ? (
                            <span className="font-mono text-slate-600">
                              {msg.model}
                            </span>
                          ) : null}
                          <span>·</span>
                          <span>{recalledCount} recalled</span>
                          {msg.retainStatus === "retained" ? (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                                <CheckCircle2 className="h-3 w-3" />
                                Saved to Hindsight
                              </span>
                            </>
                          ) : msg.retainStatus === "error" ? (
                            <>
                              <span>·</span>
                              <span
                                title={msg.retainError}
                                className="inline-flex items-center gap-1 font-medium text-amber-700"
                              >
                                <AlertTriangle className="h-3 w-3" />
                                Retain error: {msg.retainError}
                              </span>
                            </>
                          ) : null}
                        </div>
                      ) : null}
                    </div>

                    {isUser ? (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-white text-blue-700">
                        <User className="h-4 w-4" />
                      </div>
                    ) : null}
                  </div>
                );
              })
            )}

            {/* Loading Indicator Bubble */}
            {isSending ? (
              <div className="flex items-start gap-3">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
                  <Loader2 className="h-4 w-4 animate-spin" />
                </div>
                <div className="rounded-2xl border border-blue-100 bg-white px-4 py-3 text-sm text-slate-600 shadow-sm">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 animate-pulse rounded-full bg-blue-600" />
                    <span>
                      Recalling memories from Hindsight &amp; generating Groq
                      response...
                    </span>
                  </div>
                </div>
              </div>
            ) : null}

            <div ref={messagesEndRef} />
          </div>

          {/* Honest Error Banner with Retry */}
          {errorBanner ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800 sm:px-5">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{errorBanner}</span>
              </div>
              {lastFailedMessage ? (
                <button
                  type="button"
                  disabled={isSending}
                  onClick={() => void sendMessageText(lastFailedMessage, false)}
                  className="inline-flex items-center gap-1 rounded-lg border border-rose-300 bg-white px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  <RotateCcw className="h-3 w-3" />
                  Retry
                </button>
              ) : null}
            </div>
          ) : null}

          {/* Composer */}
          <form
            onSubmit={handleSendMessage}
            className="border-t border-blue-100 bg-white p-3 sm:p-4"
          >
            <div className="flex items-end gap-2.5">
              <textarea
                rows={2}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    void handleSendMessage(e);
                  }
                }}
                placeholder={`Message support as ${
                  activeCustomer ? activeCustomer.name : selectedBankId
                }...`}
                className="min-h-[44px] flex-1 resize-none rounded-xl border border-blue-200 bg-slate-50/70 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={isSending || !input.trim() || !selectedBankId}
                className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-blue-300"
              >
                {isSending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                <span className="hidden sm:inline">
                  {isSending ? "Thinking..." : "Send"}
                </span>
              </button>
            </div>
          </form>
        </Card>

        {/* Right Live Memory Context Panel */}
        {showContextPanel ? (
          <Card className="flex w-full shrink-0 flex-col overflow-hidden xl:w-84">
            <div className="border-b border-blue-100 bg-blue-50/50 px-4 py-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Database className="h-4 w-4 text-blue-600" />
                  <h2 className="text-sm font-semibold text-slate-900">
                    Recalled Memory Context
                  </h2>
                </div>
                <Badge variant={activeMemories.length > 0 ? "emerald" : "blue"}>
                  {activeMemories.length}
                </Badge>
              </div>
              <p className="mt-1 truncate font-mono text-[11px] text-blue-700">
                Bank: {selectedBankId || "none"}
              </p>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-4">
              {activeMemories.length === 0 ? (
                <div className="rounded-xl border border-dashed border-blue-200 bg-blue-50/30 p-4 text-center text-xs leading-relaxed text-slate-500">
                  {latestAssistantMsg?.recallStatus === "error"
                    ? `Hindsight recall reported an error: ${latestAssistantMsg.recallError}`
                    : "Memories recalled from Hindsight Cloud for this customer will appear here on each turn."}
                </div>
              ) : (
                activeMemories.map((mem) => (
                  <div
                    key={mem.id}
                    className="rounded-xl border border-blue-100 bg-white p-3 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="blue">{mem.type}</Badge>
                      {mem.occurredStart ? (
                        <span className="text-[11px] text-slate-400">
                          {new Date(mem.occurredStart).toLocaleDateString()}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-700">
                      {mem.text}
                    </p>
                    {mem.context ? (
                      <p className="mt-1.5 text-[11px] text-slate-400">
                        Context: {mem.context}
                      </p>
                    ) : null}
                  </div>
                ))
              )}
            </div>
          </Card>
        ) : null}
      </div>
    </div>
  );
}
