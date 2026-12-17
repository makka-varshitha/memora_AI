import { CustomerProfile } from "@/types/memora";

/**
 * Initial customer workspace directory mapping UI customer records
 * to deterministic Hindsight memory bank IDs.
 * Does not contain simulated AI memories or fake analytics.
 */
export const DEFAULT_CUSTOMERS: CustomerProfile[] = [
  {
    id: "1",
    bankId: "memora-customer-acme-01",
    name: "Elena Rostova",
    company: "Acme Cloud Systems",
    email: "elena.rostova@acmecloud.example",
    planTier: "Enterprise",
    accountStatus: "Priority",
  },
  {
    id: "2",
    bankId: "memora-customer-nova-02",
    name: "Marcus Vance",
    company: "NovaPay Logistics",
    email: "m.vance@novapay.example",
    planTier: "Growth",
    accountStatus: "Active",
  },
  {
    id: "3",
    bankId: "memora-customer-veridian-03",
    name: "Priya Nair",
    company: "Veridian Health",
    email: "priya@veridianhealth.example",
    planTier: "Enterprise",
    accountStatus: "Onboarding",
  },
];

export const GROQ_MODEL_OPTIONS = [
  {
    id: "openai/gpt-oss-120b",
    label: "GPT-OSS 120B",
    description: "High-capability reasoning & support responses",
  },
  {
    id: "qwen/qwen3.8-27b",
    label: "Qwen 3.8 27B",
    description: "Fast, articulate support replies",
  },
  {
    id: "openai/gpt-oss-20b",
    label: "GPT-OSS 20B",
    description: "Lightweight, low-latency inference",
  },
];
