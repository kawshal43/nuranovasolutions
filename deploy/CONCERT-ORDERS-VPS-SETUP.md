# Concert Photography Orders — Ubuntu VPS Setup (Using VPS Manager)

This guide deploys `orders-api/` on your existing Ubuntu VPS (`nuranova.lk`) using your existing PostgreSQL server, without touching `Aplus kids` or the Java `backend/`.

---

## Step 1 — Create an Isolated PostgreSQL Database (One-Time)

In **VPS Manager**, open **Terminal** and run:

```bash
sudo -u postgres psql
```

Inside `psql`, run (replace `STRONG_DB_PASSWORD` with your own password):

```sql
CREATE USER nuranova_orders WITH PASSWORD 'STRONG_DB_PASSWORD';
CREATE DATABASE nuranova_orders OWNER nuranova_orders;
\q
```

The `concert_orders` table and indexes are created **automatically** when `orders-api` starts — no manual migrations needed.

---

## Step 2 — Create Persistent Receipt Folder (Outside `dist/`)

Keeping uploaded bank slips outside `nuranova/dist/` guarantees frontend updates never wipe receipts:

```bash
mkdir -p /home/ubuntu/Documents/aplus/dont_delete/nuranova-orders-data/receipts
```

---

## Step 3 — Install `orders-api` & Configure `.env`

In **VPS Manager → Files**, open `/home/ubuntu/Documents/aplus/dont_delete/nuranova` → click **Open terminal here**:

```bash
cd /home/ubuntu/Documents/aplus/dont_delete/nuranova/orders-api
npm ci --omit=dev
cp .env.example .env
```

Edit `orders-api/.env` (using VPS Manager's built-in editor or `nano .env`) and set:

```env
HOST=127.0.0.1
PORT=4100
DATABASE_URL=postgresql://nuranova_orders:STRONG_DB_PASSWORD@127.0.0.1:5432/nuranova_orders
RECEIPTS_DIR=/home/ubuntu/Documents/aplus/dont_delete/nuranova-orders-data/receipts
ADMIN_PASSWORD=YOUR_STRONG_ADMIN_PASSWORD
ADMIN_SESSION_SECRET=REPLACE_WITH_64_CHAR_RANDOM_HEX
COOKIE_SECURE=true
ALLOWED_ORIGINS=https://nuranova.lk,https://www.nuranova.lk
ORDER_PREFIX=RS
```

Tip: generate a strong random secret with:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

---

## Step 4 — Install `systemd` Service (Managed Directly Inside VPS Manager → Server)

```bash
sudo cp /home/ubuntu/Documents/aplus/dont_delete/nuranova/deploy/nuranova-orders.service /etc/systemd/system/nuranova-orders.service
sudo systemctl daemon-reload
sudo systemctl enable --now nuranova-orders
sudo systemctl status nuranova-orders
```

Verify health:
```bash
curl http://127.0.0.1:4100/api/orders/health
```
Expected: `{"ok":true,"engine":"postgresql"}`

You will now see `nuranova-orders` inside **VPS Manager → Server** (start, stop, restart, and live journal logs).

---

## Step 5 — Add Nginx Proxy & Build Frontend

1. Merge `deploy/nginx-orders-snippet.conf` into your `nuranova.lk` Nginx site config (inside the HTTPS `server { ... }` block, **above** `location /api/` and `location /`).
2. Test and reload Nginx:
   ```bash
   sudo nginx -t && sudo systemctl reload nginx
   ```
3. Build the updated React frontend:
   ```bash
   cd /home/ubuntu/Documents/aplus/dont_delete/nuranova
   npm ci
   npm run build
   ```

---

## URLs After Deployment

- **Private Client Order Form (share only with concert parents):** `https://nuranova.lk/payment`
- **Admin Dashboard (password-protected, CSV export & slip viewer):** `https://nuranova.lk/payment/admin`

> **Before going live to the public:** Remember to remove the temporary `Payment` development button at the bottom of `src/pages/BloomPhotography.jsx` (marked with `/* Temporary development shortcut ... */`) and run `npm run build` again.
