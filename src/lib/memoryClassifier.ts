import type {
  CustomerMemorySections,
  RecalledMemoryItem,
} from "@/types/memora";

const PREFERENCE_PATTERNS = [
  /\bprefer(s|red|ence|ences)?\b/i,
  /\bfavorite\b/i,
  /\blikes?\b/i,
  /\bdislikes?\b/i,
  /\btimezone\b/i,
  /\blanguage\b/i,
  /\bemail\s+only\b/i,
  /\bcontact\s+(via|by|through)\b/i,
  /\bnotification(s)?\b/i,
  /\bchannel\b/i,
  /\bdark\s+mode\b/i,
];

const COMPLAINT_PATTERNS = [
  /\bcomplaint(s)?\b/i,
  /\bissue(s)?\b/i,
  /\bproblem(s)?\b/i,
  /\bbug(s)?\b/i,
  /\bbroken\b/i,
  /\bfail(ed|ing|ure)?\b/i,
  /\berror(s)?\b/i,
  /\boutage(s)?\b/i,
  /\bfrustrat(ed|ing)\b/i,
  /\brefund\b/i,
  /\bticket\b/i,
  /\bescalat(e|ed|ion)\b/i,
  /\bunable\s+to\b/i,
  /\bnot\s+working\b/i,
  /\bcrash(ed|ing)?\b/i,
  /\bdelay(ed)?\b/i,
];

const PRODUCT_PATTERNS = [
  /\bpurchas(ed|e|ing)\b/i,
  /\bbought\b/i,
  /\border(ed|s)?\b/i,
  /\bsubscription\b/i,
  /\bplan(\s+tier)?\b/i,
  /\blicense(s)?\b/i,
  /\bproduct(s)?\b/i,
  /\bpackage\b/i,
  /\benterprise\b/i,
  /\baddon\b/i,
  /\brenewal\b/i,
  /\binvoice\b/i,
  /\bsku\b/i,
  /\bhardware\b/i,
  /\bsoftware\b/i,
  /\bsso\b/i,
  /\bwebhook(s)?\b/i,
];

const SOLUTION_PATTERNS = [
  /\bresolv(ed|ing|e|ution)\b/i,
  /\bfix(ed|es|ing)?\b/i,
  /\bsolution(s)?\b/i,
  /\bworkaround\b/i,
  /\bconfigured\b/i,
  /\benabled\b/i,
  /\breset\b/i,
  /\bpatched\b/i,
  /\brecommend(ed|ation)?\b/i,
  /\bguided\b/i,
  /\bwalk(ed)?\s+through\b/i,
  /\bsteps\s+to\b/i,
];

const CONVERSATION_PATTERNS = [
  /\bcustomer(\s*\([^)]+\))?\s*:/i,
  /\bsupport\s+agent\s*:/i,
  /\bconversation\b/i,
  /\bchat\b/i,
];

function matchesAny(text: string, patterns: RegExp[]): boolean {
  return patterns.some((pattern) => pattern.test(text));
}

function hasTag(item: RecalledMemoryItem, candidates: string[]): boolean {
  if (!item.tags?.length) return false;
  const lowered = item.tags.map((t) => t.toLowerCase());
  return candidates.some((c) => lowered.includes(c));
}

/**
 * Classifies actual Hindsight memory units into structured customer support
 * dashboard sections without fabricating or modifying memory text.
 */
export function classifyCustomerMemories(
  items: RecalledMemoryItem[]
): CustomerMemorySections {
  const sections: CustomerMemorySections = {
    preferences: [],
    complaints: [],
    products: [],
    solutions: [],
    conversations: [],
  };

  for (const item of items) {
    const combined = `${item.text} ${item.context ?? ""}`;

    if (
      hasTag(item, ["preference", "preferences"]) ||
      matchesAny(combined, PREFERENCE_PATTERNS)
    ) {
      sections.preferences.push(item);
    }

    if (
      hasTag(item, ["complaint", "complaints", "issue"]) ||
      matchesAny(combined, COMPLAINT_PATTERNS)
    ) {
      sections.complaints.push(item);
    }

    if (
      hasTag(item, ["product", "products", "purchase", "billing"]) ||
      matchesAny(combined, PRODUCT_PATTERNS)
    ) {
      sections.products.push(item);
    }

    if (
      hasTag(item, ["solution", "solutions", "resolution"]) ||
      matchesAny(combined, SOLUTION_PATTERNS)
    ) {
      sections.solutions.push(item);
    }

    if (
      hasTag(item, ["support-chat", "conversation"]) ||
      matchesAny(combined, CONVERSATION_PATTERNS) ||
      item.type === "experience"
    ) {
      sections.conversations.push(item);
    }
  }

  return sections;
}

export function deduplicateMemories(
  lists: RecalledMemoryItem[][]
): RecalledMemoryItem[] {
  const seenIds = new Set<string>();
  const seenTexts = new Set<string>();
  const merged: RecalledMemoryItem[] = [];

  for (const list of lists) {
    for (const item of list) {
      const normalizedText = item.text.trim().toLowerCase();
      if (seenIds.has(item.id) || (normalizedText && seenTexts.has(normalizedText))) {
        continue;
      }
      seenIds.add(item.id);
      if (normalizedText) seenTexts.add(normalizedText);
      merged.push(item);
    }
  }

  return merged.sort((a, b) => {
    const ta = a.occurredStart ? Date.parse(a.occurredStart) : 0;
    const tb = b.occurredStart ? Date.parse(b.occurredStart) : 0;
    return tb - ta;
  });
}
