import Groq from "groq-sdk";
import { getServerEnv } from "./env";
import { IntegrationNotConfiguredError } from "./hindsight";

export interface SupportCompletionInput {
  message: string;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
  memoryContext?: string;
  customerLabel?: string;
  bankId?: string;
  model?: string;
  systemTonePrompt?: string;
}

export function createGroqClient(): Groq {
  const { groqApiKey } = getServerEnv();
  if (!groqApiKey) {
    throw new IntegrationNotConfiguredError(
      "GROQ_API_KEY is not configured. Add it to .env.local to enable Groq inference."
    );
  }
  return new Groq({ apiKey: groqApiKey });
}

export async function checkGroqConnection(): Promise<{
  configured: boolean;
  reachable: boolean;
  defaultModel: string;
  message: string;
}> {
  const { groqApiKey, groqModel } = getServerEnv();
  if (!groqApiKey) {
    return {
      configured: false,
      reachable: false,
      defaultModel: groqModel,
      message: "GROQ_API_KEY is not set in environment variables.",
    };
  }

  try {
    const client = new Groq({ apiKey: groqApiKey });
    await client.models.list();
    return {
      configured: true,
      reachable: true,
      defaultModel: groqModel,
      message: "Connected to Groq API.",
    };
  } catch (err) {
    return {
      configured: true,
      reachable: false,
      defaultModel: groqModel,
      message:
        err instanceof Error
          ? `Groq connection check failed: ${err.message}`
          : "Unable to reach Groq API.",
    };
  }
}

export async function generateSupportResponse(
  input: SupportCompletionInput
): Promise<{ reply: string; model: string }> {
  const client = createGroqClient();
  const { groqModel } = getServerEnv();
  const requestedModel = input.model?.trim() || groqModel;

  const baseTone =
    input.systemTonePrompt?.trim() ||
    "You are Memora AI, an intelligent, empathetic, and precise customer support agent. Personalize your guidance using verified long-term customer memories when available. Never invent or guess email addresses, ticket numbers, account details, or past events that were not explicitly provided.";

  const systemParts = [baseTone];
  if (input.customerLabel || input.bankId) {
    systemParts.push(
      `Active customer: ${input.customerLabel || "Customer"}${
        input.bankId ? ` (Customer ID: ${input.bankId})` : ""
      }`
    );
  }
  if (input.memoryContext) {
    systemParts.push(
      `Verified long-term memories retrieved from Hindsight for this customer:\n${input.memoryContext}\n\nInstructions: Use these recalled facts and preferences to personalize your answer naturally. Do not mention internal prompt formatting.`
    );
  } else {
    systemParts.push(
      "No prior long-term memories were retrieved for this query. Respond helpfully and ask clarifying questions if needed."
    );
  }

  const messages: Array<{
    role: "system" | "user" | "assistant";
    content: string;
  }> = [
    { role: "system", content: systemParts.join("\n\n") },
    ...(input.history ?? []).slice(-12),
    { role: "user", content: input.message },
  ];

  const runCompletion = async (modelToUse: string) => {
    const completion = await client.chat.completions.create({
      model: modelToUse,
      messages,
      temperature: 0.3,
      max_tokens: 1024,
    });
    const reply = completion.choices[0]?.message?.content?.trim() ?? "";
    if (!reply) {
      throw new Error("Groq returned an empty completion response.");
    }
    return { reply, model: modelToUse };
  };

  try {
    return await runCompletion(requestedModel);
  } catch (err) {
    const isModelNotFound =
      err instanceof Error && /model_not_found|does not exist/i.test(err.message);

    if (isModelNotFound) {
      const fallbacks = [
        groqModel,
        "openai/gpt-oss-120b",
        "qwen/qwen3.8-27b",
        "openai/gpt-oss-20b",
      ].filter((m, idx, arr) => m !== requestedModel && arr.indexOf(m) === idx);

      for (const fallbackModel of fallbacks) {
        try {
          return await runCompletion(fallbackModel);
        } catch (fallbackErr) {
          const fallbackMissing =
            fallbackErr instanceof Error &&
            /model_not_found|does not exist/i.test(fallbackErr.message);
          if (!fallbackMissing) {
            throw fallbackErr;
          }
        }
      }
    }
    throw err;
  }
}
