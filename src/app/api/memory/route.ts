import { NextRequest, NextResponse } from "next/server";
import { HindsightError } from "@vectorize-io/hindsight-client";
import { isHindsightConfigured } from "@/lib/env";
import {
  IntegrationNotConfiguredError,
  listCustomerMemories,
  recallCustomerMemories,
  reflectCustomerMemories,
  retainCustomerMemory,
} from "@/lib/hindsight";
import type { RecallBudget } from "@/types/memora";

export async function GET(request: NextRequest) {
  const bankId = request.nextUrl.searchParams.get("bankId")?.trim();
  const type = request.nextUrl.searchParams.get("type")?.trim();
  const q = request.nextUrl.searchParams.get("q")?.trim();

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
          "Hindsight Cloud is not configured. Add HINDSIGHT_API_KEY to .env.local to inspect customer memories.",
        code: "HINDSIGHT_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  try {
    const result = await listCustomerMemories(bankId, { type, q });
    return NextResponse.json(result);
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
      err instanceof Error ? err.message : "Failed to fetch customer memories.";
    return NextResponse.json({ error: message }, { status });
  }
}

interface MemoryActionBody {
  action?: "retain" | "recall" | "reflect";
  bankId?: string;
  content?: string;
  query?: string;
  context?: string;
  tags?: string[];
  budget?: RecallBudget;
}

export async function POST(request: NextRequest) {
  if (!isHindsightConfigured()) {
    return NextResponse.json(
      {
        error:
          "Hindsight Cloud is not configured. Add HINDSIGHT_API_KEY to .env.local to run memory operations.",
        code: "HINDSIGHT_NOT_CONFIGURED",
      },
      { status: 503 }
    );
  }

  let body: MemoryActionBody;
  try {
    body = (await request.json()) as MemoryActionBody;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  try {
    const bankId = body.bankId?.trim();

    if (!bankId) {
      return NextResponse.json(
        { error: "bankId is required." },
        { status: 400 }
      );
    }

    switch (body.action) {
      case "retain": {
        const content = body.content?.trim();
        if (!content) {
          return NextResponse.json(
            { error: "Memory content is required." },
            { status: 400 }
          );
        }
        await retainCustomerMemory(bankId, content, {
          context: body.context?.trim() || undefined,
          tags: body.tags?.length ? body.tags : undefined,
        });
        return NextResponse.json({ ok: true });
      }

      case "recall": {
        const query = body.query?.trim();
        if (!query) {
          return NextResponse.json(
            { error: "Recall query is required." },
            { status: 400 }
          );
        }
        const { items } = await recallCustomerMemories(
          bankId,
          query,
          body.budget ?? "mid"
        );
        return NextResponse.json({ items });
      }

      case "reflect": {
        const query = body.query?.trim();
        if (!query) {
          return NextResponse.json(
            { error: "Reflect query is required." },
            { status: 400 }
          );
        }
        const text = await reflectCustomerMemories(
          bankId,
          query,
          body.budget ?? "mid"
        );
        return NextResponse.json({ text });
      }

      default:
        return NextResponse.json(
          { error: "Invalid action. Expected 'retain', 'recall', or 'reflect'." },
          { status: 400 }
        );
    }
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
      err instanceof Error ? err.message : "Hindsight memory request failed.";
    return NextResponse.json({ error: message }, { status });
  }
}
