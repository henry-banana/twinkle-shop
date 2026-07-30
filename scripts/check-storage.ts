import { loadEnvConfig } from "@next/env";
import { google } from "googleapis";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";

import { parseServerEnv } from "@/lib/env/schema";

async function checkLocal(root: string) {
  const probe = resolve(root, `.readiness-${crypto.randomUUID()}`);
  await mkdir(dirname(probe), { recursive: true });
  await writeFile(probe, "twinkle-storage-readiness", { flag: "wx" });
  try {
    if ((await readFile(probe, "utf8")) !== "twinkle-storage-readiness")
      throw new Error("Local storage probe content did not round-trip");
  } finally {
    await rm(probe, { force: true });
  }
  console.log(
    "DEVELOPMENT ONLY: local filesystem storage is writable; this is not Google Drive integration.",
  );
}

async function checkDrive(env: ReturnType<typeof parseServerEnv>) {
  const auth = new google.auth.OAuth2(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
  );
  auth.setCredentials({ refresh_token: env.GOOGLE_REFRESH_TOKEN });
  const drive = google.drive({ version: "v3", auth });
  const folders = [
    ["product", env.GOOGLE_PRODUCT_IMAGE_FOLDER_ID!],
    ["proof", env.GOOGLE_PAYMENT_PROOF_FOLDER_ID!],
  ] as const;
  for (const [kind, id] of folders) {
    const response = await drive.files.get({
      fileId: id,
      fields: "id,name,mimeType,trashed,capabilities(canAddChildren)",
    });
    if (
      response.data.mimeType !== "application/vnd.google-apps.folder" ||
      response.data.trashed ||
      !response.data.capabilities?.canAddChildren
    )
      throw new Error(`${kind} storage destination is not a writable folder`);
    const permissions = await drive.permissions.list({
      fileId: id,
      fields: "permissions(type,role)",
    });
    if (
      kind === "proof" &&
      permissions.data.permissions?.some(
        (permission) => permission.type === "anyone",
      )
    )
      throw new Error("Payment-proof folder has a public permission");
  }
  console.log(
    "Google Drive readiness passed for separate product and private proof folders.",
  );
}

async function run() {
  loadEnvConfig(process.cwd());
  const env = parseServerEnv(process.env);
  if (env.STORAGE_ADAPTER === "local") await checkLocal(env.LOCAL_STORAGE_PATH);
  else await checkDrive(env);
}

run().catch((error: unknown) => {
  console.error(
    `Storage readiness failed: ${error instanceof Error ? error.message : "unknown error"}`,
  );
  process.exitCode = 1;
});
