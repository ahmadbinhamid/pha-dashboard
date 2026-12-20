# Deployment Runbook

`./deploy.sh` on the server runs steps 1 to 4 and the smoke-test URLs in order. Run steps 5 and 6 yourself when a release needs them.

## 1. Back up the database

```bash
docker compose exec -T mongo mongodump --archive --gzip > backup-$(date +%Y%m%d-%H%M%S).archive.gz
```

Copy the archive off the server (scp/S3) before continuing.

## 2. Pull the release

Pull the commit you are deploying onto the server.

## 3. Check `server/.env.production`

Compare it against `server/.env.example` for any new keys, then confirm these production-specific values:

```
ENCRYPTION_KEY=<64-char hex — never rotate once set>
EBAY_CLIENT_ID=<production keyset, not SBX-...>
EBAY_CLIENT_SECRET=<production keyset>
EBAY_REDIRECT_URI=<production RuName from the eBay Developer Portal>
CLIENT_URL=<production dashboard URL>
PAYMENT_LINK_DOMAIN=partsmanager.com.au
STRIPE_DEV_WEBHOOK_SECRET=   # must stay blank in production
EBAY_API_BASE_URL=           # blank: each tenant's own sandbox flag decides
EBAY_TAXONOMY_BASE_URL=      # blank, same reason
ALERTS_TO=<inbox paged on a MongoDB connection failure>
```

- **Per-tenant settings:** eBay, Stripe and SMTP credentials are per-tenant, set in the dashboard's Settings. Only the eBay `CLIENT_ID`/`CLIENT_SECRET`/`REDIRECT_URI` are global.
- **Domain-independent uploads:** upload URLs are stored as file names and built from `UPLOADS_URL` when read, so changing the domain only needs an `.env` change.

## 4. Rebuild and restart

```bash
docker compose build backend
docker compose build dashboard-web
docker compose up -d --remove-orphans --wait --wait-timeout 180
```

- **Build order:** build `backend` first. `worker-channels`, `worker-stripe` and `worker-platform` reuse its `pha-backend:latest` image.
- **One build at a time:** both builds at once, beside the running stack, can run the server out of memory.
- **`--wait`:** returns once every healthcheck passes, and fails if one doesn't within 3 minutes. If it fails, check `docker compose ps` and that service's logs.
- **Build cache:** never run `docker builder prune -a`. It deletes the npm cache, so the next build downloads everything again.
- **Storefront:** `pha-storefront` is a separate repo and deploy.

## 5. Sync indexes

```bash
# Dry run (default): lists indexes to create and drop, changes nothing.
docker compose exec backend node scripts/syncIndexes.js
# Read the output, then apply:
docker compose exec backend node scripts/syncIndexes.js --confirm
```

- **Required for index changes:** production disables Mongoose `autoIndex`, so this script is the only way index changes reach production.
- **Safe to re-run:** it does nothing for indexes that already match and drops stale ones.

## 6. Release-specific migrations

If a release adds a one-off script under `server/scripts/`, list it here with its run order. Run it with `--dry-run` first, then `--confirm`. Once it has run in production, delete both the script and this entry.

### Pending: clean bot probes out of the 404 log

Removes scanner paths (`/.env.example`, `/login.do`) saved under "Broken links visitors hit" before the filter caught them. Run it after step 5, which creates the `last_hit_at` index this release needs.

```bash
# Preview (default): counts the matches and lists the 50 most visited, deletes nothing.
docker compose exec backend node scripts/cleanNotFoundProbes.js --tenant=<store id>
# Read the list, then delete:
docker compose exec backend node scripts/cleanNotFoundProbes.js --tenant=<store id> --confirm
```

- **All stores:** leave out `--tenant` to cover every store.
- **Can't be undone:** check that the preview lists no real page before confirming. It deletes only 404 log entries, never pages, products or redirects.

## 7. Post-deploy smoke test

- [ ] Log in as a tenant admin. The dashboard, inventory, orders and activity log show only that tenant's data.
- [ ] Create, edit and pay an order end to end, including a Stripe test payment and a refund.
- [ ] Send a payment link and open it on its `payment.` or `<store-slug>.` domain.
- [ ] In SEO, "Broken links visitors hit" no longer lists scanner paths. Opening a made-up storefront URL adds it to the list.
- [ ] On Home, click Customise, drag a widget, save and reload. The new order stays.
- [ ] In Reports, open Detailed reports and download one as PDF and one as Excel.
- [ ] In Reports, open Scheduled emails, schedule a report to yourself and click Send now. The email arrives with its attachment. `worker-platform` sends the scheduled ones, so it must be running.
- [ ] Logs for `worker-channels`, `worker-stripe` and `worker-platform` show no errors after the restart (`docker compose logs <service>`).

## Reference: domains and certificates

- **Hosts:** the domain is `partsmanager.com.au`.
  - `app.` serves the dashboard and API.
  - `payment.` and `<store-slug>.` serve payment links.
  - The bare domain and `www.` serve the marketing site (`autopartspro-web`).
  - The storefront is on `partshubaustralia.com.au`.
- **Legacy host:** `app.autopartspro.au` only serves `/uploads/` for older eBay descriptions, feeds and emails, and 301-redirects everything else. Remove that nginx block once every channel listing has been re-synced.
- **DNS:** VentraIP DNS points `A app`, `A payment`, `A *`, `A @` and `A www` at the server (`34.116.109.117`).
- **Certificate renewal:** the `certbot` container in `~/autopartspro-proxy` renews the webroot certificates every 12h, and nginx reloads every 6h.
- **Wildcard certificate:** `*.partsmanager.com.au` needs a DNS-01 challenge, which VentraIP can't automate. It can be automated with Cloudflare DNS plus `certbot-dns-cloudflare`.
- **Editing `nginx/nginx.conf`:** it's a single-file bind mount, so edit it in place (`cat new > nginx/nginx.conf`). Never `mv` over it, or the container keeps reading the old file.
