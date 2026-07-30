# Vercel deployment

Twinkle Heart deploys as one Next.js Vercel project. Production is intentionally fail-closed: it requires Neon and Google Drive and never selects PGlite or local filesystem storage.

1. Create the Neon project and follow `database.md`; retain its pooled connection URL.
2. Complete `google-drive.md` and verify the two distinct folders.
3. Import the Git repository into Vercel as one project using the repository root.
4. Add every production variable listed in `environment.md`. Use `NODE_ENV=production`, `DATABASE_ADAPTER=neon`, and `STORAGE_ADAPTER=google-drive`.
5. Before deployment, run locally against protected integration credentials:

   ```powershell
   npm ci
   npm run db:migrate
   npm run db:seed
   npm run storage:check
   npm run build
   ```

6. Deploy, then verify registration/login, catalog, COD, bank-transfer upload, admin proof review, chatbot matched/fallback responses, and analytics authorization on the final Vercel domain.
7. Remove `ADMIN_SEED_EMAIL` and `ADMIN_SEED_PASSWORD` after the initial administrator is created, then redeploy.

Do not run Drizzle `push` in production. Apply committed migrations in order. A deployment missing required Neon or Drive configuration must fail before it serves a request; never “fix” that failure by switching a production adapter to local.
