# Concert Photography Orders — OVH Ubuntu VPS Setup (`nuranova.lk`)

Tailored for your OVH VPS (`v24.13.1` Node.js, Nginx `/etc/nginx/sites-available/nuranova`, `root /home/ubuntu/Documents/aplus/dont_delete/nuranova/dist`) with **zero impact** on `aplus-frontend-1`, `aplus-backend-1`, or `aplus-db-1`.

Because your VPS runs **Node.js v24.13.1**, `orders-api` uses Node 24's built-in **SQLite WAL database** stored in `/home/ubuntu/Documents/aplus/dont_delete/nuranova-orders-data/concert-orders.sqlite` (alongside `receipts/`), completely isolated outside `dist/` and easy to back up via **VPS Manager → Files**. *(Optional: set `DATABASE_URL` in `.env` at any time if you prefer PostgreSQL.)*

---

## Step 1 — Create Persistent Data Folder (Outside `nuranova/`)

```bash
mkdir -p /home/ubuntu/Documents/aplus/dont_delete/nuranova-orders-data/receipts
```

---

## Step 2 — Pull Latest Code from GitHub (`main`) & Build Frontend

Since `/home/ubuntu/Documents/aplus/dont_delete/nuranova` may already exist, pull `main` cleanly (never touch `/home/ubuntu/Documents/aplus/dont_delete/nuranova-orders-data/`):

```bash
cd /home/ubuntu/Documents/aplus/dont_delete/nuranova
git fetch origin main
git checkout main
git pull --ff-only origin main
npm ci
npm run build
cd orders-api
npm ci --omit=dev
```

If syncing the built `/payment` bundle into `/var/www/nuranova-current` without affecting the main static SEO site:

```bash
SRC="/home/ubuntu/Documents/aplus/dont_delete/nuranova/dist"
DST="/var/www/nuranova-current"
sudo cp "$SRC/index.html" "$DST/payment-app.html"
sudo mkdir -p "$DST/payment" "$DST/assets" "$DST/media"
sudo cp -r "$SRC/payment/." "$DST/payment/"
sudo cp -r --update=none "$SRC/assets/." "$DST/assets/"
sudo cp -r --update=none "$SRC/media/." "$DST/media/"
```

---

## Step 3 — Create `orders-api/.env`

```bash
cd /home/ubuntu/Documents/aplus/dont_delete/nuranova/orders-api
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Edit `orders-api/.env` (in **VPS Manager Editor** or `nano .env`) and set:
- `ADMIN_PASSWORD` → your chosen strong admin password
- `ADMIN_SESSION_SECRET` → paste the 64-character hex printed above
- Keep `SQLITE_PATH`, `RECEIPTS_DIR`, `COOKIE_SECURE=true`, `PORT=4100` as pre-filled in `.env.example`.

---

## Step 4 — Start `nuranova-orders` systemd Service

If Node.js is installed via `nvm`, set `ExecStart` to the exact `node` binary path (`$(which node)`) so `systemd` finds it reliably:

```bash
NODE_BIN=$(which node)
sudo cp /home/ubuntu/Documents/aplus/dont_delete/nuranova/deploy/nuranova-orders.service /etc/systemd/system/nuranova-orders.service
sudo sed -i "s|ExecStart=/usr/bin/env node|ExecStart=$NODE_BIN|" /etc/systemd/system/nuranova-orders.service
sudo systemctl daemon-reload
sudo systemctl enable --now nuranova-orders
curl http://127.0.0.1:4100/api/orders/health
```

Expected: `{"ok":true,"engine":"sqlite"}` — service now appears in **VPS Manager → Server**.

---

## Step 5 — Add `/api/orders` & `/payment` Blocks to `/etc/nginx/sites-available/nuranova`

Edit `/etc/nginx/sites-available/nuranova` and paste `deploy/nginx-orders-snippet.conf` inside the HTTPS `server { ... }` block (using `^~` on `/api/orders/` so `nuranova-static.conf`'s trailing-slash regex never intercepts API routes):

```nginx
    location = /api/orders {
        client_max_body_size 10M;
        proxy_pass http://127.0.0.1:4100;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location ^~ /api/orders/ {
        client_max_body_size 10M;
        proxy_pass http://127.0.0.1:4100;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location = /payment {
        try_files /payment-app.html =404;
        add_header Cache-Control "no-cache";
    }

    location ^~ /payment/ {
        try_files $uri /payment-app.html =404;
        add_header Cache-Control "no-cache";
    }
```

Test and reload Nginx:

```bash
sudo nginx -t && sudo systemctl reload nginx
```

Verify the slashless order endpoint with an empty JSON body. The expected result is HTTP 400 with the API validation message. It creates no order.

```bash
curl -i https://nuranova.lk/api/orders -H 'Content-Type: application/json' --data '{}'
```

---

## Live URLs

- **Client Form (share privately with parents):** `https://nuranova.lk/payment`
- **Admin Dashboard:** `https://nuranova.lk/payment/admin`
