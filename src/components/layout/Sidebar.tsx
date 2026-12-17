"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BrainCircuit,
  Database,
  LayoutDashboard,
  MessageSquare,
  Settings,
  X,
} from "lucide-react";
import type { IntegrationHealthResponse } from "@/types/memora";

interface SidebarProps {
  health: IntegrationHealthResponse | null;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS = [
  {
    href: "/",
    label: "Dashboard",
    description: "Overview & customer directory",
    icon: LayoutDashboard,
  },
  {
    href: "/chat",
    label: "AI Chat",
    description: "Memory-aware support agent",
    icon: MessageSquare,
  },
  {
    href: "/memory",
    label: "Customer Memory",
    description: "Hindsight Cloud explorer",
    icon: Database,
  },
  {
    href: "/settings",
    label: "Settings",
    description: "Groq & Hindsight setup",
    icon: Settings,
  },
];

export function Sidebar({ health, mobileOpen, onCloseMobile }: SidebarProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-blue-100">
      {/* Brand header */}
      <div className="flex h-16 items-center justify-between border-b border-blue-100 px-5">
        <Link
          href="/"
          onClick={onCloseMobile}
          className="flex items-center gap-3"
        >
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 text-white shadow-sm shadow-blue-600/25">
            <BrainCircuit className="h-5 w-5" />
          </div>
          <div>
            <span className="block text-base font-bold tracking-tight text-slate-900">
              Memora AI
            </span>
            <span className="block text-[11px] font-medium text-blue-600">
              Support Memory Engine
            </span>
          </div>
        </Link>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-slate-500 hover:bg-blue-50 hover:text-blue-700 lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation links */}
      <nav className="flex-1 space-y-1.5 overflow-y-auto px-3 py-4">
        <p className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Workspace
        </p>
        {NAV_ITEMS.map((item) => {
          const active = isActive(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onCloseMobile}
              className={`group flex items-center gap-3 rounded-xl px-3 py-2.5 transition ${
                active
                  ? "bg-blue-600 text-white shadow-sm shadow-blue-600/20"
                  : "text-slate-700 hover:bg-blue-50 hover:text-blue-700"
              }`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition ${
                  active
                    ? "bg-white/15 text-white"
                    : "bg-blue-50 text-blue-600 group-hover:bg-blue-100"
                }`}
              >
                <Icon className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <p
                  className={`truncate text-sm font-semibold ${
                    active ? "text-white" : "text-slate-900"
                  }`}
                >
                  {item.label}
                </p>
                <p
                  className={`truncate text-xs ${
                    active ? "text-blue-100" : "text-slate-500"
                  }`}
                >
                  {item.description}
                </p>
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Bottom Integration Readiness Card */}
      <div className="border-t border-blue-100 p-4">
        <div className="rounded-xl border border-blue-100 bg-blue-50/60 p-3.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800">
              Integration Status
            </span>
            <Link
              href="/settings"
              onClick={onCloseMobile}
              className="text-xs font-medium text-blue-600 hover:text-blue-700"
            >
              Manage
            </Link>
          </div>
          <div className="mt-2.5 space-y-2 text-xs">
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Hindsight Cloud</span>
              <span
                className={`inline-flex items-center gap-1.5 font-medium ${
                  health?.hindsight.configured
                    ? "text-emerald-700"
                    : "text-slate-500"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    health?.hindsight.configured
                      ? "bg-emerald-500"
                      : "bg-slate-300"
                  }`}
                />
                {health?.hindsight.configured ? "Configured" : "Not Set"}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-600">Groq LLM</span>
              <span
                className={`inline-flex items-center gap-1.5 font-medium ${
                  health?.groq.configured ? "text-emerald-700" : "text-slate-500"
                }`}
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    health?.groq.configured ? "bg-emerald-500" : "bg-slate-300"
                  }`}
                />
                {health?.groq.configured ? "Configured" : "Not Set"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <aside className="hidden w-68 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile drawer overlay */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/35 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[85vw] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      ) : null}
    </>
  );
}
