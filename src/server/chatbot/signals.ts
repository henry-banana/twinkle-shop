import { normalizeQuestion } from "./normalize";

const ignoredWords = new Set([
  "a",
  "ban",
  "ben",
  "cai",
  "cho",
  "cua",
  "day",
  "duoc",
  "giup",
  "minh",
  "mot",
  "nay",
  "nhe",
  "oi",
  "sao",
  "shop",
  "thi",
  "toi",
  "tui",
  "voi",
]);

const conceptPatterns: ReadonlyArray<readonly [string, RegExp]> = [
  ["how", /\b(cach|huong dan|lam sao|nhu the nao|ra sao|sao)\b/],
  ["order", /\b(mua|dat hang|dat don|tao don|them vao gio|chot don|order)\b/],
  ["shipping", /\b(ship|giao hang|van chuyen|chuyen hang)\b/],
  ["payment", /\b(thanh toan|tra tien|cod|chuyen khoan)\b/],
  ["custom", /\b(lam rieng|dat rieng|mau rieng|theo yeu cau|custom)\b/],
  ["cancel", /\b(huy|khong mua nua|dung don|bo don)\b/],
  ["product-use", /\b(cong dung|dung de|de lam gi|dung lam gi)\b/],
];

function signalWeight(signal: string) {
  if (signal.startsWith("pair:")) return 3;
  if (signal.startsWith("concept:")) return 2;
  return 1;
}

export function extractSignals(value: string) {
  const normalized = normalizeQuestion(value).unaccented;
  const signals = new Set<string>();
  const concepts: string[] = [];

  for (const [concept, pattern] of conceptPatterns) {
    if (pattern.test(normalized)) {
      concepts.push(concept);
      signals.add(`concept:${concept}`);
    }
  }
  for (let left = 0; left < concepts.length; left += 1) {
    for (let right = left + 1; right < concepts.length; right += 1) {
      signals.add(`pair:${[concepts[left], concepts[right]].sort().join("+")}`);
    }
  }
  for (const word of normalized.split(" ").filter(Boolean)) {
    if (!ignoredWords.has(word) && word.length > 1) signals.add(`word:${word}`);
  }
  return signals;
}

export function signalCoverage(question: string, candidateTexts: string[]) {
  const questionSignals = extractSignals(question);
  if (!questionSignals.size) return 0;
  const candidateSignals = new Set(
    candidateTexts.flatMap((value) => [...extractSignals(value)]),
  );
  let totalWeight = 0;
  let matchedWeight = 0;
  for (const signal of questionSignals) {
    const weight = signalWeight(signal);
    totalWeight += weight;
    if (candidateSignals.has(signal)) matchedWeight += weight;
  }
  return totalWeight ? matchedWeight / totalWeight : 0;
}

export function isProductReferenceQuestion(question: string) {
  const value = normalizeQuestion(question).unaccented;
  const referencesCurrentProduct = /\b(cai|mon|do|san pham|mau) nay\b/.test(
    value,
  );
  const asksPurpose =
    /\b(lam gi|dung (de )?lam gi|dung de gi|cong dung|la gi)\b/.test(value);
  return (
    (referencesCurrentProduct && asksPurpose) ||
    /^cong dung( san pham)?$/.test(value)
  );
}
