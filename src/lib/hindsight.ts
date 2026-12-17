import {
  HindsightClient,
  HindsightError,
  recallResponseToPromptString,
  type Budget,
} from "@vectorize-io/hindsight-client";
import { getServerEnv } from "./env";
import type { RecalledMemoryItem, RecallBudget } from "@/types/memora";

export class IntegrationNotConfiguredError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "IntegrationNotConfiguredError";
  }
}

function isBankNotFoundError(err: unknown): boolean {
  if (err instanceof HindsightError && err.statusCode === 404) {
    return true;
  }
  if (err instanceof Error && /not found/i.test(err.message)) {
    return true;
  }
  return false;
}

export function createHindsightClient(): HindsightClient {
  const { hindsightApiKey, hindsightBaseUrl } = getServerEnv();
  if (!hindsightApiKey) {
    throw new IntegrationNotConfiguredError(
      "HINDSIGHT_API_KEY is not configured. Add it to .env.local to connect Hindsight Cloud."
    );
  }

  return new HindsightClient({
    baseUrl: hindsightBaseUrl,
    apiKey: hindsightApiKey,
  });
}

export async function ensureCustomerBank(
  bankId: string,
  customerName?: string
): Promise<void> {
  const client = createHindsightClient();
  await client.createBank(bankId, {
    name: customerName || bankId,
    retainMission:
      "Extract customer preferences, account plan details, technical environment, reported issues, and support resolutions.",
    reflectMission:
      "Synthesize accurate customer support context, recurring issues, preferences, and commitments.",
    enableObservations: true,
  });
}

export async function checkHindsightConnection(): Promise<{
  configured: boolean;
  reachable: boolean;
  baseUrl: string;
  version?: string;
  message: string;
}> {
  const { hindsightApiKey, hindsightBaseUrl } = getServerEnv();
  if (!hindsightApiKey) {
    return {
      configured: false,
      reachable: false,
      baseUrl: hindsightBaseUrl,
      message: "HINDSIGHT_API_KEY is not set in environment variables.",
    };
  }

  try {
    const client = new HindsightClient({
      baseUrl: hindsightBaseUrl,
      apiKey: hindsightApiKey,
    });
    const versionInfo = await client.getVersion();
    return {
      configured: true,
      reachable: true,
      baseUrl: hindsightBaseUrl,
      version: versionInfo.api_version,
      message: "Connected to Hindsight Cloud.",
    };
  } catch (err) {
    return {
      configured: true,
      reachable: false,
      baseUrl: hindsightBaseUrl,
      message:
        err instanceof Error
          ? `Hindsight connection check failed: ${err.message}`
          : "Unable to reach Hindsight Cloud.",
    };
  }
}

export async function recallCustomerMemories(
  bankId: string,
  query: string,
  budget: RecallBudget = "mid"
): Promise<{ items: RecalledMemoryItem[]; promptContext: string }> {
  const client = createHindsightClient();
  try {
    const response = await client.recall(bankId, query, {
      budget: budget as Budget,
      preferObservations: true,
      includeEntities: true,
      maxTokens: 2048,
    });

    const items: RecalledMemoryItem[] = (response.results ?? []).map((r) => ({
      id: r.id,
      text: r.text,
      type: r.type ?? "experience",
      context: r.context ?? undefined,
      occurredStart: r.occurred_start ?? undefined,
      tags: r.tags ?? undefined,
    }));

    const promptContext =
      items.length > 0 ? recallResponseToPromptString(response) : "";

    return { items, promptContext };
  } catch (err) {
    if (isBankNotFoundError(err)) {
      return { items: [], promptContext: "" };
    }
    throw err;
  }
}

export async function retainCustomerMemory(
  bankId: string,
  content: string,
  options?: {
    context?: string;
    tags?: string[];
    metadata?: Record<string, string>;
    customerName?: string;
  }
): Promise<void> {
  const client = createHindsightClient();
  const retainOptions = {
    timestamp: new Date(),
    context: options?.context,
    tags: options?.tags,
    metadata: options?.metadata,
  };

  try {
    await client.retain(bankId, content, retainOptions);
  } catch (err) {
    if (isBankNotFoundError(err)) {
      await ensureCustomerBank(bankId, options?.customerName);
      await client.retain(bankId, content, retainOptions);
      return;
    }
    throw err;
  }
}

export async function listCustomerMemories(
  bankId: string,
  options?: { type?: string; q?: string; limit?: number }
): Promise<{ items: RecalledMemoryItem[]; total: number }> {
  const client = createHindsightClient();
  try {
    const response = await client.listMemories(bankId, {
      limit: options?.limit ?? 50,
      type: options?.type && options.type !== "all" ? options.type : undefined,
      q: options?.q?.trim() || undefined,
    });

    const items: RecalledMemoryItem[] = (response.items ?? []).map((item) => ({
      id: item.id,
      text: item.text ?? "",
      type: item.fact_type ?? "experience",
      context: item.context ?? undefined,
      occurredStart:
        item.occurred_start ?? item.mentioned_at ?? item.date ?? undefined,
    }));

    return {
      items,
      total: response.total ?? items.length,
    };
  } catch (err) {
    if (isBankNotFoundError(err)) {
      return { items: [], total: 0 };
    }
    throw err;
  }
}

export async function reflectCustomerMemories(
  bankId: string,
  query: string,
  budget: RecallBudget = "mid"
): Promise<string> {
  const client = createHindsightClient();
  const response = await client.reflect(bankId, query, {
    budget: budget as Budget,
  });
  return response.text;
}
