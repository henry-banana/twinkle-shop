import { describe, expect, it } from "vitest";
import { normalizeQuestion } from "@/server/chatbot/normalize";
import { scoreKnowledge } from "@/server/chatbot/score";
describe("chatbot matching", () => {
  it("normalizes Vietnamese while retaining the original", () =>
    expect(normalizeQuestion("  Phí   SHIP ở TP.HCM??? ")).toEqual({
      original: "Phí   SHIP ở TP.HCM???",
      normalized: "phí ship ở tphcm",
      unaccented: "phi ship o tphcm",
    }));
  it("ranks textual relevance above unrelated priority", () => {
    const match = scoreKnowledge("phí ship nội thành", {
      canonicalQuestion: "Phí ship nội thành bao nhiêu",
      alternatives: [],
      keywords: ["ship", "nội thành"],
      priority: 0,
    });
    const unrelated = scoreKnowledge("phí ship nội thành", {
      canonicalQuestion: "Cách bảo quản hoa",
      alternatives: [],
      keywords: [],
      priority: 100,
    });
    expect(match.score).toBeGreaterThan(unrelated.score);
  });
  it("matches keywords only as complete normalized token sequences", () => {
    const partial = scoreKnowledge("shipping", {
      canonicalQuestion: "unrelated",
      alternatives: [],
      keywords: ["ship"],
      priority: 0,
    });
    const exact = scoreKnowledge("phi ship", {
      canonicalQuestion: "unrelated",
      alternatives: [],
      keywords: ["phí ship"],
      priority: 0,
    });

    expect(partial.components.keyword).toBe(0);
    expect(exact.components.keyword).toBe(1);
  });
});
