export interface ServerEnvConfig {
  groqApiKey: string | undefined;
  groqModel: string;
  hindsightApiKey: string | undefined;
  hindsightBaseUrl: string;
  hindsightBankPrefix: string;
}

export function getServerEnv(): ServerEnvConfig {
  return {
    groqApiKey: process.env.GROQ_API_KEY?.trim() || undefined,
    groqModel: process.env.GROQ_MODEL?.trim() || "openai/gpt-oss-120b",
    hindsightApiKey: process.env.HINDSIGHT_API_KEY?.trim() || undefined,
    hindsightBaseUrl:
      process.env.HINDSIGHT_BASE_URL?.trim() || "https://api.hindsight.ai",
    hindsightBankPrefix:
      process.env.HINDSIGHT_DEFAULT_BANK_PREFIX?.trim() || "memora-customer",
  };
}

export function isGroqConfigured(): boolean {
  return Boolean(getServerEnv().groqApiKey);
}

export function isHindsightConfigured(): boolean {
  return Boolean(getServerEnv().hindsightApiKey);
}
