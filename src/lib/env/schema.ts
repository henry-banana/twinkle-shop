import { z } from "zod";

const serverEnvSchema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  VERCEL: z.string().optional(),
  DATABASE_ADAPTER: z.enum(["neon", "pglite"]).default("pglite"),
  STORAGE_ADAPTER: z.enum(["google-drive", "local"]).default("local"),
  DATABASE_URL: z.string().url().optional().or(z.literal("")),
  AUTH_SECRET: z.string().min(32),
  NEXT_PUBLIC_APP_URL: z.string().url(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  GOOGLE_REFRESH_TOKEN: z.string().optional(),
  GOOGLE_PRODUCT_IMAGE_FOLDER_ID: z.string().optional(),
  GOOGLE_PAYMENT_PROOF_FOLDER_ID: z.string().optional(),
  ADMIN_SEED_EMAIL: z.string().email().optional().or(z.literal("")),
  ADMIN_SEED_PASSWORD: z.string().min(12).optional().or(z.literal("")),
  LOCAL_STORAGE_PATH: z.string().min(1).default(".local/storage"),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export function parseServerEnv(
  input: Record<string, string | undefined>,
): ServerEnv {
  const value = serverEnvSchema.parse(input);
  const deployed = value.NODE_ENV === "production" || value.VERCEL === "1";

  if (
    deployed &&
    (value.DATABASE_ADAPTER !== "neon" ||
      value.STORAGE_ADAPTER !== "google-drive")
  ) {
    throw new Error("Production requires Neon and Google Drive adapters");
  }

  if (value.DATABASE_ADAPTER === "neon" && !value.DATABASE_URL) {
    throw new Error("DATABASE_URL is required for Neon");
  }

  const driveVariables = [
    value.GOOGLE_CLIENT_ID,
    value.GOOGLE_CLIENT_SECRET,
    value.GOOGLE_REFRESH_TOKEN,
    value.GOOGLE_PRODUCT_IMAGE_FOLDER_ID,
    value.GOOGLE_PAYMENT_PROOF_FOLDER_ID,
  ];

  if (
    value.STORAGE_ADAPTER === "google-drive" &&
    driveVariables.some((item) => !item)
  ) {
    throw new Error("All Google Drive variables are required");
  }
  if (
    value.STORAGE_ADAPTER === "google-drive" &&
    value.GOOGLE_PRODUCT_IMAGE_FOLDER_ID ===
      value.GOOGLE_PAYMENT_PROOF_FOLDER_ID
  ) {
    throw new Error(
      "Product images and payment proofs require separate Google Drive folders",
    );
  }

  return value;
}
