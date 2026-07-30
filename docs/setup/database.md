# Database setup

## Local PGlite

Use `DATABASE_ADAPTER=pglite`. The application stores its PostgreSQL-compatible local
database under `.pglite/`. Run:

```powershell
npm run db:migrate
npm run db:seed
```

Both commands are designed to be repeatable. PGlite is initialized with its bundled
`pg_trgm` extension so the same chatbot candidate query and trigram indexes run locally,
in tests, and on Neon.

## Neon

1. Create a Neon project and copy its pooled PostgreSQL connection string.
2. Set `DATABASE_ADAPTER=neon` and put the connection string in `DATABASE_URL`.
3. Run `npm run db:migrate` from a protected environment.
4. Run `npm run db:seed` once to create demo catalog data and the configured admin.

Never use Drizzle `push` against production. Commit and apply generated migrations in
order. Do not edit a migration after it has been shared or applied; create a new forward
migration instead.
