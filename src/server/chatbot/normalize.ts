export function normalizeQuestion(originalInput: string) {
  const original = originalInput.trim();
  const normalized = original
    .toLocaleLowerCase("vi-VN")
    .replace(/[^\p{L}\p{N}\s]/gu, "")
    .replace(/\s+/g, " ")
    .trim();
  const unaccented = normalized
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");
  return { original, normalized, unaccented };
}
