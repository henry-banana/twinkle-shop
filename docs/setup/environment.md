# Environment setup

Hướng dẫn tiếng Việt theo từng biến để chạy local: [`huong-dan-env-local.md`](./huong-dan-env-local.md).

Twinkle Heart uses PGlite and local file storage by default on a developer machine.
Production uses Neon PostgreSQL and Google Drive. Production configuration never falls
back to local adapters.

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Generate `AUTH_SECRET`:

   ```powershell
   node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
   ```

3. Keep `DATABASE_ADAPTER=pglite` and `STORAGE_ADAPTER=local`.
4. Run `npm run db:migrate`, `npm run db:seed`, then `npm run dev`.

Local startup uses development adapters only. Run `npm run storage:check`; its explicit `DEVELOPMENT ONLY` result must not be treated as evidence that Neon or Google Drive is connected.

To seed an administrator, set `ADMIN_SEED_EMAIL` and an `ADMIN_SEED_PASSWORD` of at
least 12 characters before `npm run db:seed`. Remove those production variables after
the initial seed or credential rotation.

`.env.local`, `.local/`, and `.pglite/` are gitignored. Never prefix a secret with
`NEXT_PUBLIC_`; variables with that prefix are included in browser bundles.

## Production variables

Set these in Vercel Project Settings for Production. Preview must use separate Neon and Google Drive resources; never copy production credentials to unreviewed preview deployments. Vercel sets `NODE_ENV=production` and its `VERCEL` system variable; do not add them manually:

- `NEXT_PUBLIC_APP_URL`
- `AUTH_SECRET`
- `DATABASE_ADAPTER=neon`
- `DATABASE_URL`
- `STORAGE_ADAPTER=google-drive`
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REFRESH_TOKEN`
- `GOOGLE_PRODUCT_IMAGE_FOLDER_ID`
- `GOOGLE_PAYMENT_PROOF_FOLDER_ID`

Use `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD` only in the protected environment that runs the initial seed. Do not store them in Vercel because the application does not need them at runtime.

Store real values only in `.env.local` and Vercel Environment Variables. Rotate a
credential at its provider, replace it in Vercel, and redeploy. Revoke old Google OAuth
tokens after rotation.

Application validation fails explicitly when a production adapter or required
credential is missing. Diagnostics name the missing variable category without printing
its value.

Continue with `database.md`, `google-drive.md`, and `deployment.md` for provider creation, connection checks, deployment, rotation, and revocation.
