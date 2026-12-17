import { NextRequest, NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { checkGroqConnection } from "@/lib/groq";
import { checkHindsightConnection } from "@/lib/hindsight";
import type { IntegrationHealthResponse } from "@/types/memora";

export async function GET(request: NextRequest) {
  const liveCheck = request.nextUrl.searchParams.get("live") === "true";
  const env = getServerEnv();

  if (!liveCheck) {
    const payload: IntegrationHealthResponse = {
      groq: {
        configured: Boolean(env.groqApiKey),
        defaultModel: env.groqModel,
        message: env.groqApiKey
          ? "GROQ_API_KEY is configured."
          : "GROQ_API_KEY is not configured in .env.local.",
      },
      hindsight: {
        configured: Boolean(env.hindsightApiKey),
        baseUrl: env.hindsightBaseUrl,
        message: env.hindsightApiKey
          ? "HINDSIGHT_API_KEY is configured."
          : "HINDSIGHT_API_KEY is not configured in .env.local.",
      },
      checkedAt: new Date().toISOString(),
    };

    return NextResponse.json(payload);
  }

  const [groq, hindsight] = await Promise.all([
    checkGroqConnection(),
    checkHindsightConnection(),
  ]);

  const payload: IntegrationHealthResponse = {
    groq,
    hindsight,
    checkedAt: new Date().toISOString(),
  };

  return NextResponse.json(payload);
}
