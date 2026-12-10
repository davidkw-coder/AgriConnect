# Prisma ORM

The backend uses Prisma Client for application database access. `prisma/schema.prisma` was introspected from the existing MariaDB database; its existing tables, columns, and records were not recreated or reset.

## Local environment setup

From the `backend` directory, run `Copy-Item .env.example .env` and set the database values for your local MySQL/MariaDB instance. Replace the sample `JWT_SECRET` with a unique random value of at least 32 bytes; do not use the example placeholder in a running environment. Environment loading is relative to the backend directory, so the server can also be started from the repository root.

On Windows, generate a suitable secret with:

```powershell
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

`PORT`, `NODE_ENV`, `DB_HOST`, and `DB_PORT` default to `5000`, `development`, `localhost`, and `3306`. `DB_USER`, `DB_NAME`, and `JWT_SECRET` must be configured.

The application reads the existing `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, and `DB_NAME` values from `.env`. An optional `DATABASE_URL` can override the connection string.

Useful commands:

- `npm run prisma:generate` generates the local Prisma Client.
- `npm run prisma:validate` checks the Prisma schema.
- `npm run prisma:pull` reads the current database schema and refreshes `prisma/schema.prisma`.

The additive `npm run migrate` script adds `products.is_draft` and `farmer_profiles.cover_image_url`, then applies `002_buyer_workflows.sql` and `003_admin_categories.sql` to create persistent buyer workflows and category visibility/slug/parent metadata. Existing categories are backfilled with stable slugs and remain active. It does not drop or rewrite existing tables. Back up the database, stop the backend server, run `npm run migrate`, then run `npm run prisma:generate` and restart the server.

`prisma:pull` only introspects the database. Avoid `prisma db push`, `prisma migrate reset`, or destructive migrations when the existing database must be preserved. After changing a table outside Prisma, run `npm run prisma:pull` and then `npm run prisma:generate`.
