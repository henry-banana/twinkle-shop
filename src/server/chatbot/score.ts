import { normalizeQuestion } from "./normalize";
function tokens(value: string) {
  return new Set(
    normalizeQuestion(value).unaccented.split(" ").filter(Boolean),
  );
}
function similarity(left: string, right: string) {
  const a = tokens(left),
    b = tokens(right);
  if (!a.size || !b.size) return 0;
  const intersection = [...a].filter((item) => b.has(item)).length;
  return (2 * intersection) / (a.size + b.size);
}
export function scoreKnowledge(
  question: string,
  entry: {
    canonicalQuestion: string;
    alternatives: string[];
    keywords: string[];
    priority: number;
  },
) {
  const canonical = similarity(question, entry.canonicalQuestion);
  const alternative = Math.max(
    0,
    ...entry.alternatives.map((value) => similarity(question, value)),
  );
  const questionText = normalizeQuestion(question).unaccented;
  const keyword = entry.keywords.length
    ? entry.keywords.filter((value) =>
        questionText.includes(normalizeQuestion(value).unaccented),
      ).length / entry.keywords.length
    : 0;
  const exact = [entry.canonicalQuestion, ...entry.alternatives].some((value) =>
    questionText.includes(normalizeQuestion(value).unaccented),
  )
    ? 0.05
    : 0;
  const priority = Math.min(Math.max(entry.priority, 0), 100) / 2000;
  const score = Math.min(
    1,
    canonical * 0.45 + alternative * 0.25 + keyword * 0.2 + exact + priority,
  );
  return {
    score,
    components: { canonical, alternative, keyword, exact, priority },
  };
}
