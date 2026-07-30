import { normalizeQuestion } from "./normalize";
function tokens(value: string) {
  return new Set(
    normalizeQuestion(value).unaccented.split(" ").filter(Boolean),
  );
}
function tokenSequence(value: string) {
  return normalizeQuestion(value).unaccented.split(" ").filter(Boolean);
}
function containsSequence(haystack: string[], needle: string[]) {
  if (!needle.length || needle.length > haystack.length) return false;
  return haystack.some((_, start) =>
    needle.every((token, offset) => haystack[start + offset] === token),
  );
}
function similarity(left: string, right: string) {
  const a = tokens(left),
    b = tokens(right);
  if (!a.size || !b.size) return 0;
  const intersection = [...a].filter((item) => b.has(item)).length;
  return (2 * intersection) / (a.size + b.size);
}

const trigramCache = new Map<string, ReadonlyMap<string, number>>();

function trigrams(value: string) {
  const normalized = normalizeQuestion(value).unaccented;
  const cached = trigramCache.get(normalized);
  if (cached) return cached;
  const counts = new Map<string, number>();
  for (const word of normalized.split(" ").filter(Boolean)) {
    const padded = `  ${word} `;
    for (let index = 0; index <= padded.length - 3; index += 1) {
      const trigram = padded.slice(index, index + 3);
      counts.set(trigram, (counts.get(trigram) ?? 0) + 1);
    }
  }
  if (trigramCache.size >= 20_000) trigramCache.clear();
  trigramCache.set(normalized, counts);
  return counts;
}

export function trigramSimilarity(left: string, right: string) {
  const a = trigrams(left);
  const b = trigrams(right);
  if (!a.size || !b.size) return 0;
  let aCount = 0;
  let bCount = 0;
  let common = 0;
  for (const count of a.values()) aCount += count;
  for (const [trigram, count] of b) {
    bCount += count;
    common += Math.min(count, a.get(trigram) ?? 0);
  }
  return (2 * common) / (aCount + bCount);
}
export function scoreKnowledge(
  question: string,
  entry: {
    canonicalQuestion: string;
    alternatives: string[];
    keywords: string[];
    priority: number;
  },
  databaseSimilarity?: {
    canonical: number;
    alternative: number;
    semantic?: number;
  },
) {
  const canonical = Math.min(
    1,
    Math.max(
      0,
      databaseSimilarity?.canonical ??
        similarity(question, entry.canonicalQuestion),
    ),
  );
  const alternative = Math.min(
    1,
    Math.max(
      0,
      databaseSimilarity?.alternative ??
        Math.max(
          0,
          ...entry.alternatives.map((value) => similarity(question, value)),
        ),
    ),
  );
  const questionTokens = tokenSequence(question);
  const uniqueKeywords = [
    ...new Map(
      entry.keywords.map((value) => [tokenSequence(value).join(" "), value]),
    ).values(),
  ];
  const matchedKeywords = uniqueKeywords.filter((value) =>
    containsSequence(questionTokens, tokenSequence(value)),
  );
  const keyword = matchedKeywords.length ? 1 : 0;
  const strongestKeywordLength = Math.max(
    0,
    ...matchedKeywords.map((value) => tokenSequence(value).length),
  );
  const keywordEvidence =
    strongestKeywordLength >= 2
      ? 0.58
      : strongestKeywordLength === 1 && questionTokens.length === 1
        ? 0.55
        : 0;
  const configuredPhrases = [entry.canonicalQuestion, ...entry.alternatives];
  const strictExact = configuredPhrases.some(
    (value) => normalizeQuestion(value).unaccented === question,
  );
  const exact = strictExact
    ? 0.3
    : configuredPhrases.some((value) =>
          containsSequence(questionTokens, tokenSequence(value)),
        )
      ? 0.05
      : 0;
  const priority = Math.min(Math.max(entry.priority, 0), 100) / 2000;
  const semantic = Math.min(1, Math.max(0, databaseSimilarity?.semantic ?? 0));
  const weightedScore =
    canonical * 0.45 + alternative * 0.25 + keyword * 0.2 + exact + priority;
  const semanticEvidence = semantic >= 0.9 ? 0.62 : semantic >= 0.75 ? 0.58 : 0;
  const score = Math.min(
    1,
    Math.max(weightedScore, keywordEvidence, semanticEvidence),
  );
  return {
    score,
    components: {
      canonical,
      alternative,
      keyword,
      exact,
      priority,
      semantic,
      baseScore: Math.max(weightedScore, keywordEvidence),
    },
  };
}
