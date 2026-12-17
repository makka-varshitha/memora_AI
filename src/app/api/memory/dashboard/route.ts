import { NextRequest, NextResponse } from "next/server";
import { HindsightError } from "@vectorize-io/hindsight-client";
import { isHindsightConfigured } from "@/lib/env";
import {
  IntegrationNotConfiguredError,
  listCustomerMemories,
  recallCustomerMemories,
} from "@/lib/hindsight";
import {
  classifyCustomerMemories,
  deduplicateMemories,
} from "@/lib/memoryClassifier";
import type {
  CustomerMemoryDashboardResponse,
  RecallBudget,
  RecalledMemoryItem,
} from "@/types/memora";

export async function GET(request: NextRequest) {
  const bankId = request.nextUrl.searchParams.get("bankId")?.trim();
  const budgetParam = request.nextUrl.searchParams.get("budget")?.trim();
  const budget: RecallBudget =
    budgetParam === "low" || budgetParam === "high" ? budgetParam : "mid";

  if (!bankId) {
    return NextResponse.json(
      { error: "bankId query parameter is required." },
      { status: 400 }
    );
  }

  if (!isHindsightConfigured()) {
    return NextResponse.json(
      {
        error:
          "Hindsight Cloud is not configured. Add HINDSIGHT_API_KEY to .env.local to retrieve customer memory.",
        code: "HINDSIGHT_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  try {
    const listed = await listCustomerMemories(bankId, { limit: 100 });
    let recalledItems: RecalledMemoryItem[] = [];
    let recallWarning: string | undefined;

    try {
      const recalled = await recallCustomerMemories(
        bankId,
        "customer preferences, previous complaints, purchased products, support solutions, and recent conversations",
        budget
      );
      recalledItems = recalled.items;
    } catch (err) {
      recallWarning =
        err instanceof Error
          ? err.message
          : "Hindsight recall encountered an error.";
    }

    const allMemories = deduplicateMemories([recalledItems, listed.items]);
    const sections = classifyCustomerMemories(allMemories);
    const retrievedAt = new Date().toISOString();

    let lastInteractionAt: string | null = null;
    for (const mem of allMemories) {
      if (mem.occurredStart && !Number.isNaN(Date.parse(mem.occurredStart))) {
        lastInteractionAt = new Date(mem.occurredStart).toISOString();
        break;
      }
    }

    const retrievalStatus = recallWarning ? "partial" : "success";
    const retrievalMessage = recallWarning
      ? `Retrieved ${allMemories.length} stored memories from Hindsight listMemories (semantic recall reported: ${recallWarning}).`
      : `Memory retrieved successfully from Hindsight Cloud (${allMemories.length} memories found).`;

    const payload: CustomerMemoryDashboardResponse = {
      bankId,
      retrievedAt,
      lastInteractionAt,
      totalCount: allMemories.length,
      retrievalStatus,
      retrievalMessage,
      recallWarning,
      sections,
      allMemories,
    };

    return NextResponse.json(payload);
  } catch (err) {
    if (err instanceof IntegrationNotConfiguredError) {
      return NextResponse.json({ error: err.message }, { status: 503 });
    }
    const status =
      err instanceof HindsightError &&
      err.statusCode &&
      err.statusCode >= 400 &&
      err.statusCode < 600
        ? err.statusCode
        : 500;
    const message =
      err instanceof Error
        ? err.message
        : "Failed to retrieve customer memory dashboard from Hindsight.";
    return NextResponse.json({ error: message }, { status });
  }
}
