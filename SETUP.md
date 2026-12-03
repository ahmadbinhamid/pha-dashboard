# First-time setup

How to get Parts Manager running on a new machine or server, starting from an empty database. To ship updates to a server that is already running, follow [DEPLOYMENT_RUNBOOK.md](DEPLOYMENT_RUNBOOK.md) instead.

The frontend is at the repo root (`src/`); the API and workers are in `server/`.

## Requirements

- Node 22 (both `package.json` files require `>=22 <23`)
- MongoDB 7
- Redis, for the job queues
- Typesense 27.1, for product search

## Local development

### 1. Start the databases

MongoDB and Redis run natively through Homebrew; only Typesense runs in Docker.

```bash
brew tap mongodb/brew
brew install mongodb-community@7.0 redis
brew services start mongodb-community@7.0
brew services start redis

docker run -d --name pha-dev-typesense -p 8108:8108 \
  -e TYPESENSE_API_KEY=xyz -e TYPESENSE_DATA_DIR=/data \
  -v pha-typesense:/data --restart unless-stopped typesense/typesense:27.1
```

### 2. Install and configure

```bash
npm install
npm --prefix server install
cp .env.example .env
cp server/.env.example server/.env
```

In `server/.env`, set at least:

- `JWT_SECRET`: a long random string.
- `ENCRYPTION_KEY`: from `openssl rand -hex 32`. It encrypts stored eBay, Stripe and SMTP credentials, so never change it once data exists.
- `SUPERADMIN_EMAIL` and `SUPERADMIN_PASSWORD` (8+ characters): the first admin's login. The seed refuses to run without them.
- `TYPESENSE_API_KEY`: must match the key the container was started with (`xyz` above).

The other defaults in the example work locally. SMTP can stay blank until you need email.

### 3. Create indexes and seed

Run these from `server/`:

```bash
node scripts/syncIndexes.js --confirm   # creates every collection's indexes
npm run seed:superadmin                 # first store, admin login, locations, categories
npm run seed:vehicles                   # shared make/model/year fitment catalogue
npm run reindex:products                # creates the empty search collection
```

All four are safe to run again.

`seed:superadmin` creates the **Parts Hub Australia** store with demo locations and categories. To set up a store for a different business instead, run:

```bash
node scripts/createDemoTenant.js --email=<admin email> --password=<password> --company="<business name>" --confirm
```

That creates the store and its Admin, with no demo data.

### 4. Run it

```bash
npm run dev
```

This starts the dashboard (http://localhost:5173), the API (port 7000, or `PORT` in `server/.env`), and the platform and channel workers. The Stripe worker isn't included; to test payments, also run `npm --prefix server run worker:stripe`.

Log in with `SUPERADMIN_EMAIL` and `SUPERADMIN_PASSWORD`.

## New server (Docker)

On a server, every service runs in Docker from `docker-compose.yml`, and the containers read `server/.env.production`.

1. Clone the repo into `~/pha-dashboard`.
2. Create `server/.env.production` from `server/.env.example` with production values. Check the list in step 3 of the runbook.
3. Build and start everything:
   ```bash
   docker network inspect pha-net >/dev/null 2>&1 || docker network create pha-net
   docker compose build backend
   docker compose build dashboard-web
   docker compose up -d --wait
   ```
4. Run the same one-time steps inside the backend container:
   ```bash
   docker compose exec -T backend node scripts/syncIndexes.js --confirm
   docker compose exec -T backend node scripts/seedSuperAdmin.js
   docker compose exec -T backend node scripts/seedVehicleModels.js --confirm
   docker compose exec -T backend node scripts/reindexProducts.js
   ```
   `syncIndexes` is required here: production never builds indexes on its own.
5. Point DNS and certificates at the server, as described in the runbook's "Reference: domains and certificates" section.
6. Log in, then add each store's eBay, Stripe and SMTP credentials under Settings. Those are per store, not env vars.

## Tests

```bash
cd server && npm test   # needs the local MongoDB running
npx tsc --noEmit -p tsconfig.json && npx eslint src   # frontend, from the repo root
```

See [server/TESTING.md](server/TESTING.md) for test fixtures and cleanup.
