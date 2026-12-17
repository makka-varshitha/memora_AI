"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import type { IntegrationHealthResponse } from "@/types/memora";

interface TopHeaderProps {
  health: IntegrationHealthResponse | null;
  onOpenMobileMenu: () => void;
}

const ROUTE_TITLES: Record<string, { title: string; subtitle: string }> = {
  "/": {
    title: "Support Operations Dashboard",
    subtitle: "Customer workspaces, memory architecture, and integration readiness",
  },
  "/chat": {
    title: "AI Support Agent Chat",
    subtitle: "Context-aware support powered by Hindsight recall & Groq inference",
  },
  "/memory": {
    title: "Customer Memory Dashboard",
    subtitle: "Inspect customer preferences, complaints, products, solutions, and chat history from Hindsight",
  },
  "/settings": {
    title: "Workspace & Integration Settings",
    subtitle: "Configure Groq LLM preferences and Hindsight Cloud connectivity",
  },
};

export function TopHeader({ health, onOpenMobileMenu }: TopHeaderProps) {
  const pathname = usePathname();
  const meta =
    ROUTE_TITLES[pathname] ??
    ROUTE_TITLES[
      Object.keys(ROUTE_TITLES).find(
        (key) => key !== "/" && pathname.startsWith(key)
      ) ?? "/"
    ];

  const bothReady = Boolean(
    health?.groq.configured && health?.hindsight.configured
  );

  return (
    <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-blue-100 bg-white/95 px-4 backdrop-blur sm:px-6">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-blue-100 bg-white text-slate-700 hover:bg-blue-50 hover:text-blue-700 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <h1 className="truncate text-base font-semibold text-slate-900 sm:text-lg">
            {meta.title}
          </h1>
          <p className="hidden truncate text-xs text-slate-500 sm:block">
            {meta.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5">
        <Link href="/settings" className="hidden sm:inline-flex">
          <Badge variant={bothReady ? "emerald" : "blue"}>
            <ShieldCheck className="h-3.5 w-3.5" />
            {bothReady ? "Cloud Ready" : "Setup Pending"}
          </Badge>
        </Link>
        <Link
          href="/chat"
          className="inline-flex items-center rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm shadow-blue-600/20 transition hover:bg-blue-700"
        >
          Open Agent
        </Link>
      </div>
    </header>
  );
}
