const sensitive = /password|hash|token|secret|proof|credential/i;
export function sanitizeMetadata(input: unknown, depth = 0): unknown {
  if (depth > 4) return "[truncated]";
  if (input === null || typeof input === "boolean" || typeof input === "number")
    return input;
  if (typeof input === "string") return input.slice(0, 300);
  if (Array.isArray(input))
    return input.slice(0, 30).map((item) => sanitizeMetadata(item, depth + 1));
  if (typeof input === "object") {
    const output: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(input).slice(0, 50))
      if (!sensitive.test(key))
        output[key] = sanitizeMetadata(value, depth + 1);
    return output;
  }
  return undefined;
}
