# Concert Photography Orders — OVH Ubuntu VPS Setup (`nuranova.lk`)

Tailored for your OVH VPS (`v24.13.1` Node.js, Nginx `/etc/nginx/sites-available/nuranova`, `root /home/ubuntu/Documents/aplus/dont_delete/nuranova/dist`) with **zero impact** on `aplus-frontend-1`, `aplus-backend-1`, or `aplus-db-1`.

Because your VPS runs **Node.js v24.13.1**, `orders-api` uses Node 24's built-in **SQLite WAL database** stored in `/home/ubuntu/Documents/aplus/dont_delete/nuranova-orders-data/concert-orders.sqlite` (alongside `receipts/`), completely isolated outside `dist/` and easy to back up via **VPS Manager → Files**. *(Optional: set `DATABASE_URL` in `.env` at any time if you prefer PostgreSQL.)*

---

## Step 1 — Create Persistent Data Folder (Outside `nuranova/`)

```bash
mkdir -p /home/ubuntu/Documents/aplus/dont_delete/nuranova-orders-data/receipts
```

---

## Step 2 — Pull Latest Code from GitHub (`pymnt/shanal`) & Build Frontend

Since `/home/ubuntu/Documents/aplus/dont_delete/nuranova` currently has no `.git` folder, clone safely alongside and swap cleanly (keeping a backup of your current folder):

```bash
cd /home/ubuntu/Documents/aplus/dont_delete
git clone -b pymnt/shanal https://github.com/kawshal43/nuranovasolutions.git nuranova-new
cd nuranova-new
npm ci
npm run build
cd orders-api
npm ci --omit=dev
```

Once built cleanly, swap the live folder:

```bash
cd /home/ubuntu/Documents/aplus/dont_delete
mv nuranova nuranova-backup-$(date +%Y%m%d-%H%M%S)
mv nuranova-new nuranova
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

```bash
sudo cp /home/ubuntu/Documents/aplus/dont_delete/nuranova/deploy/nuranova-orders.service /etc/systemd/system/nuranova-orders.service
sudo systemctl daemon-reload
sudo systemctl enable --now nuranova-orders
curl http://127.0.0.1:4100/api/orders/health
```

Expected: `{"ok":true,"engine":"sqlite"}` — service now appears in **VPS Manager → Server**.

---

## Step 5 — Add `/api/orders/` Block to `/etc/nginx/sites-available/nuranova`

Edit `/etc/nginx/sites-available/nuranova` and paste `deploy/nginx-orders-snippet.conf` **right above** `location /api/`:

```nginx
    # Route order creation internally so the browser keeps the POST body.
    location = /api/orders {
        rewrite ^ /api/orders/ last;
    }

    location /api/orders/ {
        client_max_body_size 10M;
        proxy_pass http://127.0.0.1:4100;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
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
