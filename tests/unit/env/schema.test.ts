import { describe, expect, it } from "vitest";

import { parseServerEnv } from "@/lib/env/schema";

const localEnv = {
  NODE_ENV: "development",
  DATABASE_ADAPTER: "pglite",
  STORAGE_ADAPTER: "local",
  AUTH_SECRET: "a".repeat(32),
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
} as const;

describe("server environment policy", () => {
  it("allows local adapters outside production", () => {
    expect(parseServerEnv(localEnv)).toMatchObject({
      DATABASE_ADAPTER: "pglite",
      STORAGE_ADAPTER: "local",
      LOCAL_STORAGE_PATH: ".local/storage",
    });
  });

  it("rejects local adapters on Vercel", () => {
    expect(() =>
      parseServerEnv({
        ...localEnv,
        NODE_ENV: "production",
        VERCEL: "1",
        NEXT_PUBLIC_APP_URL: "https://example.vercel.app",
      }),
    ).toThrow(/Neon and Google Drive/i);
  });

  it("requires every Google Drive credential for the production adapter", () => {
    expect(() =>
      parseServerEnv({
        ...localEnv,
        DATABASE_ADAPTER: "neon",
        STORAGE_ADAPTER: "google-drive",
        DATABASE_URL: "postgresql://example.invalid/twinkle",
      }),
    ).toThrow(/Google Drive variables/i);
  });
});
