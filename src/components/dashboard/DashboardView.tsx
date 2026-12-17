"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BrainCircuit,
  Cpu,
  Database,
  MessageSquare,
  Plus,
  RefreshCw,
  Settings,
  Users,
} from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { IntegrationNotice } from "@/components/ui/IntegrationNotice";
import {
  useCustomersStore,
  useWorkspaceSettingsStore,
} from "@/lib/useWorkspaceStore";
import type { CustomerProfile, IntegrationHealthResponse } from "@/types/memora";

export function DashboardView() {
  const [health, setHealth] = useState<IntegrationHealthResponse | null>(null);
  const { customers, updateCustomers } = useCustomersStore();
  const { settings } = useWorkspaceSettingsStore();
  const [showAddForm, setShowAddForm] = useState(false);

  const [newName, setNewName] = useState("");
  const [newCompany, setNewCompany] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPlan, setNewPlan] = useState<CustomerProfile["planTier"]>("Growth");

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

  const handleAddCustomer = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newCompany.trim()) return;

    const slug = newCompany
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "");
    const prefix = settings?.bankPrefix || "memora-customer";
    const bankId = `${prefix}-${slug}-${Date.now().toString().slice(-4)}`;

    const created: CustomerProfile = {
      id: String(Date.now()),
      bankId,
      name: newName.trim(),
      company: newCompany.trim(),
      email:
        newEmail.trim() ||
        `${newName.trim().toLowerCase().replace(/\s+/g, ".")}@example.com`,
      planTier: newPlan,
      accountStatus: "Active",
    };

    const updated = [created, ...customers];
    updateCustomers(updated);

    setNewName("");
    setNewCompany("");
    setNewEmail("");
    setShowAddForm(false);
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-blue-600 via-blue-700 to-blue-800 p-6 text-white shadow-lg shadow-blue-900/15 sm:p-8">
        <div className="relative z-10 flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-blue-50 backdrop-blur-xs">
              <BrainCircuit className="h-3.5 w-3.5" />
              Memora AI Support Platform
            </span>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Customer support with persistent long-term memory
            </h2>
            <p className="text-sm leading-relaxed text-blue-100 sm:text-base">
              Combine Hindsight Cloud&apos;s semantic, graph, and temporal
              memory banks with Groq&apos;s low-latency inference so every
              support interaction builds lasting customer intelligence.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/chat"
              className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50"
            >
              <MessageSquare className="h-4 w-4" />
              Launch AI Chat
            </Link>
            <Link
              href="/memory"
              className="inline-flex items-center gap-2 rounded-xl border border-white/30 bg-white/10 px-4 py-2.5 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/20"
            >
              <Database className="h-4 w-4" />
              Explore Memories
            </Link>
          </div>
        </div>
      </section>

      <IntegrationNotice health={health} requireGroq requireHindsight />

      {/* Status & Readiness Grid */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Customer Banks
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-2xl font-bold text-slate-900">
            {customers.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Active customer workspaces mapped to bank IDs
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Hindsight Cloud
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Database className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Badge
              variant={health?.hindsight.configured ? "emerald" : "amber"}
            >
              {health?.hindsight.configured ? "Configured" : "Awaiting API Key"}
            </Badge>
          </div>
          <p className="mt-2 truncate text-xs text-slate-500">
            {health?.hindsight.baseUrl ?? "https://api.hindsight.ai"}
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Groq Inference
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <Cpu className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2">
            <Badge variant={health?.groq.configured ? "emerald" : "amber"}>
              {health?.groq.configured ? "Configured" : "Awaiting API Key"}
            </Badge>
          </div>
          <p className="mt-2 truncate text-xs font-mono text-slate-500">
            {settings?.groqModel ??
              health?.groq.defaultModel ??
              "llama-3.3-70b-versatile"}
          </p>
        </Card>

        <Card className="p-5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Memory Pipeline
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
              <RefreshCw className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-lg font-bold text-slate-900">
            {settings?.autoRetainConversations !== false
              ? "Auto-Retain On"
              : "Manual Retain"}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Recall budget:{" "}
            <span className="font-semibold uppercase text-blue-700">
              {settings?.recallBudget ?? "mid"}
            </span>
          </p>
        </Card>
      </section>

      {/* Architecture Pipeline + Quick Links */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader
            title="Real-Time Memory & Inference Architecture"
            description="How each support turn interacts with Hindsight Cloud and Groq when keys are active"
            action={
              <Link
                href="/settings"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-600 hover:text-blue-700"
              >
                <Settings className="h-3.5 w-3.5" />
                Configure Pipeline
              </Link>
            }
          />
          <div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-3">
            <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                1
              </span>
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                Hindsight Recall
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Queries the customer&apos;s memory bank via semantic, keyword,
                graph, and temporal retrieval before generating a reply.
              </p>
            </div>

            <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                2
              </span>
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                Groq Inference
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Injects verified recalled facts into Groq&apos;s LLM completion
                endpoint for fast, context-aware customer support answers.
              </p>
            </div>

            <div className="rounded-xl border border-blue-100 bg-blue-50/40 p-4">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">
                3
              </span>
              <h3 className="mt-3 text-sm font-semibold text-slate-900">
                Hindsight Retain
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Persists new support resolutions, preferences, and world facts
                back into the bank so future agents remember automatically.
              </p>
            </div>
          </div>
        </Card>

        <Card>
          <CardHeader
            title="Quick Actions"
            description="Jump directly into core Memora workflows"
          />
          <div className="space-y-3 p-5">
            <Link
              href="/chat"
              className="flex items-center justify-between rounded-xl border border-blue-100 bg-white p-3.5 transition hover:border-blue-300 hover:bg-blue-50/40"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Start Support Session
                </p>
                <p className="text-xs text-slate-500">
                  Test Groq + Hindsight memory chat
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-blue-600" />
            </Link>

            <Link
              href="/memory"
              className="flex items-center justify-between rounded-xl border border-blue-100 bg-white p-3.5 transition hover:border-blue-300 hover:bg-blue-50/40"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Inspect Memory Banks
                </p>
                <p className="text-xs text-slate-500">
                  Retain notes, recall facts, or reflect
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-blue-600" />
            </Link>

            <Link
              href="/settings"
              className="flex items-center justify-between rounded-xl border border-blue-100 bg-white p-3.5 transition hover:border-blue-300 hover:bg-blue-50/40"
            >
              <div>
                <p className="text-sm font-semibold text-slate-900">
                  Verify API Connections
                </p>
                <p className="text-xs text-slate-500">
                  Run live health checks on keys
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-blue-600" />
            </Link>
          </div>
        </Card>
      </section>

      {/* Customer Workspace Directory */}
      <Card>
        <CardHeader
          title="Customer Memory Workspaces"
          description="Select a customer profile to open a support session or inspect their Hindsight memory bank"
          action={
            <button
              type="button"
              onClick={() => setShowAddForm((prev) => !prev)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-blue-700"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Customer
            </button>
          }
        />

        {showAddForm ? (
          <form
            onSubmit={handleAddCustomer}
            className="grid grid-cols-1 gap-3 border-b border-blue-100 bg-blue-50/40 p-5 sm:grid-cols-2 lg:grid-cols-5"
          >
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Contact name"
              className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
            <input
              type="text"
              required
              value={newCompany}
              onChange={(e) => setNewCompany(e.target.value)}
              placeholder="Company name"
              className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Email (optional)"
              className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
            />
            <select
              value={newPlan}
              onChange={(e) =>
                setNewPlan(e.target.value as CustomerProfile["planTier"])
              }
              className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none"
            >
              <option value="Enterprise">Enterprise</option>
              <option value="Growth">Growth</option>
              <option value="Starter">Starter</option>
            </select>
            <div className="flex gap-2">
              <button
                type="submit"
                className="flex-1 rounded-lg bg-blue-600 px-3 py-2 text-sm font-semibold text-white hover:bg-blue-700"
              >
                Save
              </button>
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-lg border border-blue-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : null}

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-blue-100 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                <th className="px-5 py-3">Customer</th>
                <th className="px-5 py-3">Hindsight Bank ID</th>
                <th className="px-5 py-3">Plan</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-blue-50">
              {customers.map((customer) => (
                <tr
                  key={customer.id}
                  className="transition hover:bg-blue-50/30"
                >
                  <td className="px-5 py-3.5">
                    <p className="font-semibold text-slate-900">
                      {customer.name}
                    </p>
                    <p className="text-xs text-slate-500">
                      {customer.company} · {customer.email}
                    </p>
                  </td>
                  <td className="px-5 py-3.5">
                    <code className="rounded-md bg-blue-50 px-2 py-1 font-mono text-xs text-blue-700">
                      {customer.bankId}
                    </code>
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge variant="blue">{customer.planTier}</Badge>
                  </td>
                  <td className="px-5 py-3.5">
                    <Badge
                      variant={
                        customer.accountStatus === "Priority"
                          ? "amber"
                          : customer.accountStatus === "Onboarding"
                          ? "slate"
                          : "emerald"
                      }
                    >
                      {customer.accountStatus}
                    </Badge>
                  </td>
                  <td className="px-5 py-3.5 text-right">
                    <div className="inline-flex items-center gap-2">
                      <Link
                        href={`/memory?bankId=${encodeURIComponent(
                          customer.bankId
                        )}`}
                        className="rounded-lg border border-blue-200 bg-white px-2.5 py-1.5 text-xs font-medium text-blue-700 transition hover:bg-blue-50"
                      >
                        Memory
                      </Link>
                      <Link
                        href={`/chat?bankId=${encodeURIComponent(
                          customer.bankId
                        )}`}
                        className="rounded-lg bg-blue-600 px-2.5 py-1.5 text-xs font-medium text-white transition hover:bg-blue-700"
                      >
                        Chat
                      </Link>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
