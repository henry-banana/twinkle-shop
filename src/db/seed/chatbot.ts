import type { PgliteAppDatabase } from "@/db/client";
import { chatbotKnowledge } from "@/db/schema";
import { normalizeQuestion } from "@/server/chatbot/normalize";
import { and, eq, inArray } from "drizzle-orm";
import { chatbotSeedEntries } from "./chatbot-catalog";

const legacyIntentKeys = ["payment", "made-to-order", "pickup"];

function sameArray(left: string[], right: string[]) {
  return JSON.stringify(left) === JSON.stringify(right);
}

export async function seedChatbot(db: PgliteAppDatabase) {
  const desiredEntries = chatbotSeedEntries.map((entry) => ({
    ...entry,
    normalizedQuestion: normalizeQuestion(entry.canonicalQuestion).unaccented,
    normalizedAlternatives: entry.alternatives.map(
      (value) => normalizeQuestion(value).unaccented,
    ),
  }));

  await db.transaction(async (transaction) => {
    await transaction
      .update(chatbotKnowledge)
      .set({ isActive: false, updatedAt: new Date() })
      .where(
        and(
          inArray(chatbotKnowledge.intentKey, legacyIntentKeys),
          eq(chatbotKnowledge.isActive, true),
        ),
      );

    const currentEntries = await transaction
      .select()
      .from(chatbotKnowledge)
      .where(
        inArray(
          chatbotKnowledge.intentKey,
          desiredEntries.map((entry) => entry.intentKey),
        ),
      );
    const currentByIntent = new Map(
      currentEntries.map((entry) => [entry.intentKey, entry]),
    );

    for (const desired of desiredEntries) {
      const current = currentByIntent.get(desired.intentKey);
      const unchanged =
        current?.canonicalQuestion === desired.canonicalQuestion &&
        current.normalizedQuestion === desired.normalizedQuestion &&
        sameArray(current.alternatives, desired.alternatives) &&
        sameArray(
          current.normalizedAlternatives,
          desired.normalizedAlternatives,
        ) &&
        sameArray(current.keywords, desired.keywords) &&
        current.answer === desired.answer &&
        current.category === desired.category &&
        current.priority === desired.priority &&
        current.isActive;
      if (unchanged) continue;

      if (current) {
        await transaction
          .update(chatbotKnowledge)
          .set({ ...desired, isActive: true, updatedAt: new Date() })
          .where(eq(chatbotKnowledge.id, current.id));
      } else {
        await transaction
          .insert(chatbotKnowledge)
          .values({ ...desired, isActive: true });
      }
    }
  });
}
