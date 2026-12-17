import { NextRequest, NextResponse } from "next/server";
import { isGroqConfigured, isHindsightConfigured } from "@/lib/env";
import { generateSupportResponse } from "@/lib/groq";
import {
  IntegrationNotConfiguredError,
  recallCustomerMemories,
  retainCustomerMemory,
} from "@/lib/hindsight";
import type {
  ChatApiResponse,
  RecallBudget,
  RecalledMemoryItem,
  RecallStageStatus,
  RetainStageStatus,
} from "@/types/memora";

interface ChatRequestBody {
  bankId?: string;
  customerLabel?: string;
  message?: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  model?: string;
  recallBudget?: RecallBudget;
  autoRetain?: boolean;
  systemTonePrompt?: string;
}

export async function POST(request: NextRequest) {
  let body: ChatRequestBody;
  try {
    body = (await request.json()) as ChatRequestBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  try {
    const message = body.message?.trim();
    const bankId = body.bankId?.trim();

    if (!message) {
      return NextResponse.json(
        { error: "Message is required." },
        { status: 400 }
      );
    }

    if (!bankId) {
      return NextResponse.json(
        { error: "Customer bankId is required to isolate customer memory." },
        { status: 400 }
      );
    }

    if (!isGroqConfigured()) {
      return NextResponse.json(
        {
          error:
            "Groq inference is not configured. Add GROQ_API_KEY to .env.local to enable live AI chat.",
          code: "GROQ_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    const hindsightConnected = isHindsightConfigured();
    let recalledMemories: RecalledMemoryItem[] = [];
    let promptContext = "";
    let recallStatus: RecallStageStatus = hindsightConnected
      ? "empty"
      : "unconfigured";
    let recallError: string | undefined;

    if (hindsightConnected) {
      try {
        const recalled = await recallCustomerMemories(
          bankId,
          message,
          body.recallBudget ?? "mid"
        );
        recalledMemories = recalled.items;
        promptContext = recalled.promptContext;
        recallStatus = recalledMemories.length > 0 ? "retrieved" : "empty";
      } catch (err) {
        recallStatus = "error";
        recallError =
          err instanceof Error
            ? err.message
            : "Failed to recall memories from Hindsight Cloud.";
      }
    }

    const { reply, model } = await generateSupportResponse({
      message,
      history: body.history,
      memoryContext: promptContext,
      customerLabel: body.customerLabel,
      bankId,
      model: body.model,
      systemTonePrompt: body.systemTonePrompt,
    });

    let memoryRetained = false;
    let retainStatus: RetainStageStatus = !hindsightConnected
      ? "unconfigured"
      : body.autoRetain === false
      ? "skipped"
      : "retained";
    let retainError: string | undefined;

    if (hindsightConnected && body.autoRetain !== false) {
      try {
        const customerHeader = body.customerLabel
          ? `Customer (${body.customerLabel})`
          : `Customer (${bankId})`;
        await retainCustomerMemory(
          bankId,
          `${customerHeader}: ${message}\nSupport Agent: ${reply}`,
          {
            context: "Customer support conversation turn",
            tags: ["support-chat"],
            metadata: {
              customer_id: bankId,
              source: "memora-ai-chat",
            },
            customerName: body.customerLabel,
          }
        );
        memoryRetained = true;
        retainStatus = "retained";
      } catch (err) {
        memoryRetained = false;
        retainStatus = "error";
        retainError =
          err instanceof Error
            ? err.message
            : "Failed to retain conversation turn to Hindsight Cloud.";
      }
    }

    const payload: ChatApiResponse = {
      reply,
      model,
      bankId,
      recalledMemories,
      recallStatus,
      recallError,
      memoryRetained,
      retainStatus,
      retainError,
      hindsightConnected,
    };

    return NextResponse.json(payload);
  } catch (err) {
    if (err instanceof IntegrationNotConfiguredError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }

    const upstreamStatus =
      typeof (err as { status?: unknown })?.status === "number"
        ? ((err as { status: number }).status)
        : 500;
    const status =
      upstreamStatus >= 400 && upstreamStatus < 600 ? upstreamStatus : 500;
    const message =
      err instanceof Error ? err.message : "Failed to process chat request.";
    return NextResponse.json({ error: message }, { status });
  }
}
