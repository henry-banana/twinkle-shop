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
  it("accepts a meaningful keyword phrase but rejects a generic token", () => {
    const meaningful = scoreKnowledge(
      "bên shop có thu tiền lúc giao tới nhà không",
      {
        canonicalQuestion: "unrelated",
        alternatives: [],
        keywords: ["thu tiền lúc giao"],
        priority: 0,
      },
    );
    const generic = scoreKnowledge("mình thích món hàng này", {
      canonicalQuestion: "unrelated",
      alternatives: [],
      keywords: ["hàng"],
      priority: 0,
    });

    expect(meaningful.score).toBeGreaterThanOrEqual(0.55);
    expect(generic.score).toBeLessThan(0.55);
  });
  it("does not treat a one-word keyword as a substring intent match", () => {
    const greeting = {
      canonicalQuestion: "Xin chào Twinkle Heart",
      alternatives: ["hi"],
      keywords: ["hi"],
      priority: 90,
    };

    expect(scoreKnowledge("hi", greeting).score).toBeGreaterThanOrEqual(0.55);
    expect(scoreKnowledge("hi sinh", greeting).score).toBeLessThan(0.55);
  });
});
