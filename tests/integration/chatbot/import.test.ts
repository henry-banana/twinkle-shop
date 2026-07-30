import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createTestDatabase, type PgliteAppDatabase } from "@/db/client";
import { chatbotKnowledge, users } from "@/db/schema";
import {
  confirmChatbotImport,
  previewChatbotImport,
} from "@/server/chatbot/import";
import type { PublicUser } from "@/server/auth/user-repository";

describe("chatbot bulk import", () => {
  let db: PgliteAppDatabase;
  let close: () => Promise<void>;
  let admin: PublicUser;

  beforeEach(async () => {
    const test = await createTestDatabase();
    db = test.db;
    close = test.close;
    [admin] = await db
      .insert(users)
      .values({
        name: "Admin",
        email: `chat-import-${crypto.randomUUID()}@example.com`,
        passwordHash: "x",
        role: "ADMIN",
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        createdAt: users.createdAt,
      });
  });

  afterEach(async () => close());

  it("parses quoted CSV fields containing commas", async () => {
    const csv = [
      "intentKey,canonicalQuestion,alternatives,keywords,answer,category,priority,isActive",
      'quoted,"Câu hỏi, có dấu phẩy",,,"Câu trả lời",general,0,true',
    ].join("\n");

    const preview = await previewChatbotImport(db, admin, csv, "text/csv");
    expect(preview).toMatchObject({ valid: 1, invalid: 0 });
    await confirmChatbotImport(db, admin, preview.token);
    const [entry] = await db.select().from(chatbotKnowledge);
    expect(entry.canonicalQuestion).toBe("Câu hỏi, có dấu phẩy");
  });

  it("rejects imports containing more than 5000 rows", async () => {
    const rows = Array.from({ length: 5_001 }, (_, index) => ({
      intentKey: `row-${index}`,
      canonicalQuestion: `Câu hỏi ${index}`,
      alternatives: [],
      keywords: [],
      answer: `Câu trả lời ${index}`,
      category: "test",
      priority: 0,
      isActive: true,
    }));

    await expect(
      previewChatbotImport(db, admin, JSON.stringify(rows), "application/json"),
    ).rejects.toMatchObject({ code: "IMPORT_TOO_LARGE", status: 413 });
  });

  it("reports created, updated, and rejected counts explicitly", async () => {
    await db.insert(chatbotKnowledge).values({
      intentKey: "existing",
      canonicalQuestion: "Cũ",
      normalizedQuestion: "cu",
      alternatives: [],
      normalizedAlternatives: [],
      keywords: [],
      answer: "Cũ",
      category: "test",
    });
    const rows = [
      {
        intentKey: "existing",
        canonicalQuestion: "Mới",
        alternatives: [],
        keywords: [],
        answer: "Đã cập nhật",
        category: "test",
        priority: 0,
        isActive: true,
      },
      {
        intentKey: "created",
        canonicalQuestion: "Tạo mới",
        alternatives: [],
        keywords: [],
        answer: "Nội dung mới",
        category: "test",
        priority: 0,
        isActive: true,
      },
    ];
    const preview = await previewChatbotImport(
      db,
      admin,
      JSON.stringify(rows),
      "application/json",
    );

    await expect(
      confirmChatbotImport(db, admin, preview.token),
    ).resolves.toEqual({ created: 1, updated: 1, rejected: 0 });
  });

  it("persists previews in the database, binds them to the admin, and consumes them once", async () => {
    const [otherAdmin] = await db
      .insert(users)
      .values({
        name: "Other admin",
        email: `other-chat-import-${crypto.randomUUID()}@example.com`,
        passwordHash: "x",
        role: "ADMIN",
      })
      .returning({
        id: users.id,
        name: users.name,
        email: users.email,
        role: users.role,
        createdAt: users.createdAt,
      });
    const preview = await previewChatbotImport(
      db,
      admin,
      JSON.stringify([
        {
          intentKey: "durable-preview",
          canonicalQuestion: "Bản xem trước bền vững",
          alternatives: [],
          keywords: [],
          answer: "Nội dung",
          category: "test",
          priority: 0,
          isActive: true,
        },
      ]),
      "application/json",
    );

    await expect(
      confirmChatbotImport(db, otherAdmin, preview.token),
    ).rejects.toMatchObject({ code: "IMPORT_EXPIRED" });
    await expect(
      confirmChatbotImport(db, admin, preview.token),
    ).resolves.toMatchObject({ created: 1 });
    await expect(
      confirmChatbotImport(db, admin, preview.token),
    ).rejects.toMatchObject({ code: "IMPORT_EXPIRED" });
  });
});
