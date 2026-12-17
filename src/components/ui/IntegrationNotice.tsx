import Link from "next/link";
import { AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import type { IntegrationHealthResponse } from "@/types/memora";

interface IntegrationNoticeProps {
  health: IntegrationHealthResponse | null;
  requireGroq?: boolean;
  requireHindsight?: boolean;
}

export function IntegrationNotice({
  health,
  requireGroq = false,
  requireHindsight = false,
}: IntegrationNoticeProps) {
  if (!health) return null;

  const missing: string[] = [];
  if (requireGroq && !health.groq.configured) {
    missing.push("Groq API (GROQ_API_KEY)");
  }
  if (requireHindsight && !health.hindsight.configured) {
    missing.push("Hindsight Cloud (HINDSIGHT_API_KEY)");
  }

  if (missing.length === 0) {
    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-sm text-blue-900">
        <div className="flex items-center gap-2.5">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-blue-600" />
          <span>
            Required integrations configured. Live requests will use your{" "}
            <span className="font-medium">.env.local</span> credentials.
          </span>
        </div>
        <Link
          href="/settings"
          className="inline-flex items-center gap-1 font-medium text-blue-700 hover:text-blue-800"
        >
          Integration Settings
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-white px-4 py-3.5 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-600">
          <AlertCircle className="h-4 w-4" />
        </div>
        <div>
          <p className="text-sm font-semibold text-slate-900">
            Integration keys required: {missing.join(" & ")}
          </p>
          <p className="mt-0.5 text-xs text-slate-600">
            Memora AI does not simulate or fake AI responses. Configure your keys
            in <code className="rounded bg-blue-50 px-1.5 py-0.5 text-blue-700">.env.local</code>{" "}
            to enable live Groq inference and Hindsight Cloud memory operations.
          </p>
        </div>
      </div>
      <Link
        href="/settings"
        className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
      >
        Configure Integrations
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
