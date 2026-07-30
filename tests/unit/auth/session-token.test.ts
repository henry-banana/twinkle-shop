import { describe, expect, it } from "vitest";

import {
  createSessionToken,
  hashSessionToken,
} from "@/server/auth/session-token";

describe("session token helpers", () => {
  it("creates an opaque token and deterministic SHA-256 hash", () => {
    const token = createSessionToken();
    const hash = hashSessionToken(token);

    expect(token.length).toBeGreaterThanOrEqual(32);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hashSessionToken(token)).toBe(hash);
    expect(hash).not.toContain(token);
  });
});
