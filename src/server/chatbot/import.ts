import type { PgliteAppDatabase } from "@/db/client";
import { chatbotKnowledge } from "@/db/schema";
import type { PublicUser } from "@/server/auth/user-repository";
import { requireAdmin } from "@/server/auth/current-user";
import { AuthError } from "@/server/auth/service";
import { chatbotEntrySchema } from "./admin-service";
import { normalizeQuestion } from "./normalize";

type Row = ReturnType<typeof chatbotEntrySchema.parse>;
type Preview = {
  rows: Row[];
  errors: Array<{ row: number; message: string }>;
  expiresAt: number;
};
const importGlobal = globalThis as typeof globalThis & {
  __twinkleImports?: Map<string, Preview>;
};
const previews = (importGlobal.__twinkleImports ??= new Map());

function parseText(text: string, type: string): unknown[] {
  if (type.includes("json")) {
    const value = JSON.parse(text);
    if (!Array.isArray(value)) throw new Error("JSON phải là một mảng.");
    return value;
  }
  const [headerLine, ...lines] = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .filter(Boolean);
  const headers = headerLine.split(",").map((value) => value.trim());
  return lines.map((line) =>
    Object.fromEntries(
      headers.map((header, index) => {
        let value: unknown = line.split(",")[index]?.trim() ?? "";
        if (header === "alternatives" || header === "keywords")
          value = String(value).split("|").filter(Boolean);
        if (header === "priority") value = Number(value);
        if (header === "isActive")
          value = String(value).toLowerCase() !== "false";
        return [header, value];
      }),
    ),
  );
}

export function previewChatbotImport(
  actor: PublicUser | undefined,
  text: string,
  type: string,
) {
  requireAdmin(actor);
  const source = parseText(text, type);
  const rows: Row[] = [];
  const errors: Preview["errors"] = [];
  const intents = new Set<string>();
  source.forEach((value, index) => {
    const parsed = chatbotEntrySchema.safeParse(value);
    if (!parsed.success) {
      errors.push({
        row: index + 2,
        message: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ",
      });
      return;
    }
    if (intents.has(parsed.data.intentKey)) {
      errors.push({
        row: index + 2,
        message: "Intent key bị trùng trong file.",
      });
      return;
    }
    intents.add(parsed.data.intentKey);
    rows.push(parsed.data);
  });
  const token = crypto.randomUUID();
  previews.set(token, { rows, errors, expiresAt: Date.now() + 10 * 60_000 });
  return { token, valid: rows.length, invalid: errors.length, errors };
}

export async function confirmChatbotImport(
  db: PgliteAppDatabase,
  actor: PublicUser | undefined,
  token: string,
) {
  requireAdmin(actor);
  const preview = previews.get(token);
  previews.delete(token);
  if (!preview || preview.expiresAt < Date.now())
    throw new AuthError("IMPORT_EXPIRED", "Bản xem trước đã hết hạn.", 410);
  if (preview.errors.length)
    throw new AuthError(
      "IMPORT_HAS_ERRORS",
      "Hãy sửa các dòng lỗi trước khi nhập.",
      400,
    );
  await db.transaction(async (tx) => {
    for (const row of preview.rows)
      await tx
        .insert(chatbotKnowledge)
        .values({
          ...row,
          normalizedQuestion: normalizeQuestion(row.canonicalQuestion)
            .unaccented,
        })
        .onConflictDoUpdate({
          target: chatbotKnowledge.intentKey,
          set: {
            ...row,
            normalizedQuestion: normalizeQuestion(row.canonicalQuestion)
              .unaccented,
            updatedAt: new Date(),
          },
        });
  });
  return { imported: preview.rows.length };
}
