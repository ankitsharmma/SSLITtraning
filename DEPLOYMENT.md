# Deployment guide — Hostinger domain & VPS (full stack)

This document describes how to deploy **this project** (Vite/React frontend + Node/Express API + MongoDB) to a **Hostinger VPS** with your **Hostinger-registered domain** pointing at that server. Commands assume **Ubuntu** on the VPS (the default for most Hostinger VPS templates).

**Manual deployment only:** this guide does **not** use CI/CD or GitHub Actions. You run DNS in Hostinger **hPanel**, then **SSH** on the VPS and execute each command yourself. Updates are done by **SSH + `git pull`** (or by re-uploading files if you prefer not to use Git on the server).

**Stack overview**

| Layer | Technology |
|-------|------------|
| Frontend | Built static files in `dist/` (Vite production build) |
| Backend | Node.js Express API on port **5000** (default) |
| Reverse proxy | **Nginx** (TLS, `/api`, `/uploads`, SPA `try_files`) |
| Process manager (Path A) | **PM2** |
| Containers (Path B) | **Docker Compose** |
| Database | **MongoDB Atlas** (recommended) or MongoDB on the VPS |

---

## Table of contents

1. [Prerequisites checklist](#1-prerequisites-checklist)  
2. [Part A — Hostinger domain DNS → VPS IP](#2-part-a--hostinger-domain-dns--vps-ip)  
3. [Part B — SSH into the VPS](#3-part-b--ssh-into-the-vps)  
4. [Part C — Path 1: Nginx + PM2 (recommended, step-by-step)](#4-part-c--path-1-nginx--pm2-recommended-step-by-step)  
5. [Part D — HTTPS (Let’s Encrypt) and firewall](#5-part-d--https-lets-encrypt-and-firewall)  
6. [Part E — After HTTPS: confirm backend URLs](#6-part-e--after-https-confirm-backend-urls)  
7. [Part F — Path 2: Docker Compose (alternative)](#7-part-f--path-2-docker-compose-alternative)  
8. [Frontend API URL (`VITE_API_URL`)](#8-frontend-api-url-vite_api_url)  
9. [SEO-related build variables](#9-seo-related-build-variables)  
10. [Manual updates after the first deploy](#10-manual-updates-after-the-first-deploy)  
11. [Verification and troubleshooting](#11-verification-and-troubleshooting)  
12. [Logs](#12-logs)  

---

## 1. Prerequisites checklist

Before you start, ensure you have:

- [ ] A **Hostinger VPS** with a public **IPv4** address (hPanel → **VPS** → your server → note the IP).  
- [ ] A **domain** managed in Hostinger (same account or DNS delegated to Hostinger nameservers).  
- [ ] A copy of the project on the VPS — usually **`git clone`** once, then **`git pull`** when you update (all done manually over SSH). Alternatively you can upload a ZIP over **SFTP** and extract under `/var/www/` (then run the same `npm` / `pm2` steps from that folder).  
- [ ] A **MongoDB** instance — [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) is recommended; copy the **SRV connection string**.  
- [ ] A long random **JWT secret** for production (do not reuse the example from `backend/.env.example`).  
- [ ] Chosen deployment path: **Path 1 (PM2 + Nginx)** recommended for the first production deploy, or **Path 2 (Docker)** if you prefer containers.  

---

## 2. Part A — Hostinger domain DNS → VPS IP

You must point the domain (and usually `www`) to the VPS **before** or **while** you configure Nginx and Let’s Encrypt, so certificate issuance can validate your hostnames.

### Step A.1 — Find the VPS IP

1. Log in to [Hostinger hPanel](https://hpanel.hostinger.com/).  
2. Open **VPS** → select your server.  
3. Copy the **IPv4** address (example: `93.184.216.34`).

### Step A.2 — Open the DNS zone for your domain

1. In hPanel, open **Domains** → select your domain → **DNS / DNS Zone** (wording may vary slightly).  
2. Ensure the domain uses **Hostinger nameservers** if you want to manage DNS in hPanel. If the domain uses external nameservers, create the same records at that DNS provider instead.

### Step A.3 — Create DNS records

| Type | Name / Host | Points to / Value | TTL |
|------|-------------|-------------------|-----|
| **A** | `@` (or blank for root) | Your **VPS IPv4** | Default / 14400 |
| **A** | `www` | Same **VPS IPv4** *or* use **CNAME** `www` → `@` | Default |

Remove or update any old **A** records for `@` or `www` that still point to parking pages or old hosting IPs.

### Step A.4 — Wait for propagation

DNS can take from a few minutes to 48 hours. Verify from your **local PC** (not only from the VPS):

```bash
dig +short sslcloudservices.com A
dig +short www.sslcloudservices.com A
```

Both should return your VPS IP when propagation is complete.

---

## 3. Part B — SSH into the VPS

Hostinger email or VPS panel usually shows the **root** password or how to use an **SSH key**.

Replace `YOUR_VPS_IP` and the user (`root` or `ubuntu`) as provided by Hostinger:

```bash
ssh root@YOUR_VPS_IP
```

If your VPS uses a non-default SSH port, add `-p PORT`.

**First-time recommendation:** update packages:

```bash
sudo apt update && sudo apt upgrade -y
```

---

## 4. Part C — Path 1: Nginx + PM2 (recommended, step-by-step)

Follow these steps **in order** on the VPS. Replace placeholders:

- `YOUR_VPS_IP` — VPS IPv4  
- `sslcloudservices.com` — your real domain  
- `https://github.com/YOU/ssl-cloud-it-training.git` — your Git repository URL  

### C.1 — Install system packages

```bash
sudo apt update
sudo apt install -y curl git nginx certbot python3-certbot-nginx ffmpeg
```

`ffmpeg` is used by the backend for optional video transcoding (see `backend/.env.example`).

### C.2 — Install Node.js 20 LTS

```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs
node -v
npm -v
```

### C.3 — Install PM2 globally

```bash
sudo npm install -g pm2
```

### C.4 — Create web root and clone the repository

```bash
sudo mkdir -p /var/www
sudo chown -R "$USER:$USER" /var/www
cd /var/www
git clone https://github.com/YOU/ssl-cloud-it-training.git ssl-cloud-it-training
cd ssl-cloud-it-training
```

If the repository is **private**, configure a [deploy key](https://docs.github.com/en/authentication/connecting-to-github-with-ssh/managing-deploy-keys/deploy-keys) or HTTPS credentials on the server before `git clone`.

### C.5 — Frontend: production environment and build

Same-origin API (Nginx proxies `/api` to Node) is the usual setup — leave `VITE_API_URL` empty.

```bash
cd /var/www/ssl-cloud-it-training
cp .env.example .env.production
nano .env.production
```

Set at least (use your real domain, **no** trailing slash on `VITE_SITE_URL`):

```env
VITE_SITE_URL=https://sslcloudservices.com
# VITE_API_URL=     ← leave empty for same-origin /api
```

Optional: `VITE_GA_MEASUREMENT_ID`, `VITE_OG_IMAGE_URL` — see `.env.example` and `SEO-GUIDE.md`.

Build:

```bash
npm ci
npm run build
```

Confirm `dist/index.html` exists:

```bash
ls -la dist/index.html
```

### C.6 — Backend: install dependencies and configure `.env`

```bash
cd /var/www/ssl-cloud-it-training/backend
npm ci
cp .env.example .env
nano .env
```

Set **at least** (adjust to your secrets and URLs):

| Variable | Example / notes |
|----------|------------------|
| `PORT` | `5000` |
| `MONGODB_URI` | Atlas SRV string or `mongodb://127.0.0.1:27017/course_platform` |
| `JWT_SECRET` | Long random string (unique in production) |
| `JWT_EXPIRES_IN` | e.g. `7d` |
| `FRONTEND_URL` | `https://sslcloudservices.com` (must match the URL users open in the browser; update after TLS if you started with `http`) |
| `API_PUBLIC_URL` | `https://sslcloudservices.com` (no trailing slash; used for public file URLs) |

Create upload directories:

```bash
mkdir -p uploads/videos uploads/images uploads/pdfs
cd /var/www/ssl-cloud-it-training
```

### C.7 — Start the API with PM2

From the **repository root** (`/var/www/ssl-cloud-it-training`):

```bash
cd /var/www/ssl-cloud-it-training
pm2 start deploy/pm2-ecosystem.config.cjs
pm2 save
pm2 startup
```

Run the **exact** command `pm2 startup` prints (often a `sudo env PATH=...` line) so the process restarts after reboot.

Check the API locally:

```bash
curl -s http://127.0.0.1:5000/api/health
```

You should see JSON with `"status":"OK"`.

### C.8 — Nginx: site configuration

Copy the sample site file and edit `server_name` and `root` if paths differ:

```bash
sudo cp /var/www/ssl-cloud-it-training/deploy/nginx-ssl-cloud-it-training.conf /etc/nginx/sites-available/ssl-cloud-it-training
sudo nano /etc/nginx/sites-available/ssl-cloud-it-training
```

- Set `server_name` to `sslcloudservices.com www.sslcloudservices.com`.  
- Confirm `root` is `/var/www/ssl-cloud-it-training/dist`.  
- Confirm `upstream sslit_backend` points to `127.0.0.1:5000` (default API port).

Enable the site and reload Nginx:

```bash
sudo ln -sf /etc/nginx/sites-available/ssl-cloud-it-training /etc/nginx/sites-enabled/ssl-cloud-it-training
sudo nginx -t
sudo systemctl reload nginx
```

### C.9 — Quick test over HTTP (before TLS)

From your PC browser, open `http://sslcloudservices.com` (HTTP only until the next section). You should see the SPA; API calls go to `/api` on the same host.

```bash
curl -s http://sslcloudservices.com/api/health
```

---

## 5. Part D — HTTPS (Let’s Encrypt) and firewall

### D.1 — Obtain TLS certificates

```bash
sudo certbot --nginx -d sslcloudservices.com -d www.sslcloudservices.com
```

Follow the prompts (email, agree to terms). Certbot will modify the Nginx server block for HTTPS.

Renewals are scheduled by a systemd timer; you can test with:

```bash
sudo certbot renew --dry-run
```

### D.2 — Firewall (UFW)

Allow SSH first, then HTTP/HTTPS:

```bash
sudo ufw allow OpenSSH
sudo ufw allow 'Nginx Full'
sudo ufw enable
sudo ufw status
```

If SSH runs on a custom port, allow that port instead of only `OpenSSH`.

---

## 6. Part E — After HTTPS: confirm backend URLs

If you temporarily used `http://` in `backend/.env` for `FRONTEND_URL` or `API_PUBLIC_URL`, update them to **`https://sslcloudservices.com`**, then restart PM2:

```bash
nano /var/www/ssl-cloud-it-training/backend/.env
# fix FRONTEND_URL and API_PUBLIC_URL to https://sslcloudservices.com
cd /var/www/ssl-cloud-it-training
pm2 restart sslit-api
```

CORS allows the origin listed in `FRONTEND_URL`; a mismatch causes browser errors.

Rebuild the frontend if you change `VITE_*` variables:

```bash
cd /var/www/ssl-cloud-it-training
nano .env.production
npm ci && npm run build
```

---

## 7. Part F — Path 2: Docker Compose (alternative)

Use this path if you prefer **Docker** instead of PM2 for the API and a small **Nginx** image for the built SPA. Compose file: [`deploy/docker/docker-compose.yml`](deploy/docker/docker-compose.yml).

### F.1 — Install Docker Engine and Compose plugin

```bash
sudo apt update
sudo apt install -y docker.io docker-compose-plugin
sudo usermod -aG docker "$USER"
```

Log out and SSH back in so the `docker` group applies.

```bash
docker --version
docker compose version
```

### F.2 — Clone and prepare `backend/.env`

Same as Path 1: create **`/var/www/ssl-cloud-it-training/backend/.env`** with `MONGODB_URI`, `JWT_SECRET`, `FRONTEND_URL`, `API_PUBLIC_URL`, etc. **Do not commit** secrets.

Optional **repo root** `.env` for build args (empty = browser uses same-origin `/api`):

```env
VITE_API_URL=
```

### F.3 — Build and start containers

From **repository root**:

```bash
cd /var/www/ssl-cloud-it-training
docker compose -f deploy/docker/docker-compose.yml --env-file backend/.env build
docker compose -f deploy/docker/docker-compose.yml --env-file backend/.env up -d
```

- The **web** container listens on **127.0.0.1:8080** on the host.  
- Put **host Nginx** in front for TLS and proxy `location /` to `http://127.0.0.1:8080` (example in **F.3.1** below).  
- Uploads persist in the **`sslit_uploads`** volume.

### F.3.1 — Host Nginx in front of Docker (TLS on the VPS)

The compose stack exposes the SPA container on **127.0.0.1:8080**. On the **host**, use a separate Nginx site (or add a `server` block) that terminates HTTPS and proxies to that port. Example `location /` block:

```nginx
location / {
    proxy_pass http://127.0.0.1:8080;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
    client_max_body_size 600M;
}
```

Then run Certbot against that server name, e.g.:

```bash
sudo certbot --nginx -d sslcloudservices.com -d www.sslcloudservices.com
```

### F.4 — Stop PM2 if you migrated from Path 1

```bash
pm2 delete sslit-api 2>/dev/null || true
```

---

## 8. Frontend API URL (`VITE_API_URL`)

Browser requests are built in [`src/lib/api.ts`](src/lib/api.ts) using `getApiBaseUrl()`.

| Scenario | `VITE_API_URL` in `.env.production` |
|----------|-------------------------------------|
| Same domain; Nginx proxies `/api` to Node | Leave **empty** or omit |
| API on another host | `https://api.yourdomain.com/api` then rebuild |

---

## 9. SEO-related build variables

For correct canonical URLs, Open Graph links, and `dist/sitemap.xml` generation, set in **`.env.production`** before `npm run build`:

```env
VITE_SITE_URL=https://sslcloudservices.com
```

Optional: `VITE_OG_IMAGE_URL`. After deploy, add the `Sitemap:` line in `public/robots.txt` and redeploy. Details: [`SEO-GUIDE.md`](SEO-GUIDE.md).

---

## 10. Manual updates after the first deploy

Each time you change code on your PC: **commit**, push to your Git remote (if you use Git), SSH to the VPS, then run the block below. No automation is required.

### Path 1 (PM2 + Nginx)

```bash
cd /var/www/ssl-cloud-it-training
git pull
npm ci && npm run build
cd backend && npm ci && cd ..
pm2 restart sslit-api
pm2 save
```

### Path 2 (Docker)

```bash
cd /var/www/ssl-cloud-it-training
git pull
docker compose -f deploy/docker/docker-compose.yml --env-file backend/.env build
docker compose -f deploy/docker/docker-compose.yml --env-file backend/.env up -d
```

**Warning:** Do not delete **`backend/uploads`** on the server (or Docker volume **`sslit_uploads`**) unless you intend to remove user-uploaded media.

---

## 13. Verification and troubleshooting

| Check | Command or action |
|-------|-------------------|
| API health (public) | `curl -s https://sslcloudservices.com/api/health` |
| Website | Open `https://sslcloudservices.com` in a browser |
| Nginx syntax | `sudo nginx -t` |

| Problem | What to check |
|---------|----------------|
| **502** / API unreachable | `pm2 status`, `pm2 logs sslit-api`; or `docker compose ... ps` and logs |
| **413** on upload | Nginx `client_max_body_size` (already set high in sample config) |
| **CORS** errors | `FRONTEND_URL` must exactly match browser origin (scheme + host, no wrong port) |
| **`git pull` fails** (private repo) | Deploy key or credentials on the VPS |
| **MongoDB errors** | `MONGODB_URI`, Atlas IP allowlist (**Network Access** → allow VPS IP or `0.0.0.0/0` for testing only) |
| **Video processing** | `ffmpeg` installed (Path 1); Docker image includes tooling for Path 2 |

---

## 12. Logs

| Path | Command / location |
|------|---------------------|
| PM2 | `pm2 logs sslit-api` |
| Nginx | `/var/log/nginx/sslit_access.log`, `sslit_error.log` (per sample config) |
| Docker | `docker compose -f deploy/docker/docker-compose.yml logs -f` |

**Uptime checks:** `GET https://sslcloudservices.com/api/health`.

---

## Reference — tools vs. paths

| Tool | Role |
|------|------|
| **Git** | Optional but convenient: `git pull` on the VPS for manual updates |
| **Nginx** | TLS termination, static SPA, reverse proxy to Node |
| **PM2** | Keeps `sslit-api` running and restarts on failure (Path 1) |
| **Docker** | Reproducible API + web containers (Path 2) |
| **Certbot** | Free Let’s Encrypt certificates |

Pick **Path 1** or **Path 2** — not both at once for the same app.

**Advanced (not covered here):** example Kubernetes manifests live in [`deploy/k8s/example-bundle.yaml`](deploy/k8s/example-bundle.yaml). Optional GitHub Actions workflows exist under [`.github/workflows/`](.github/workflows/) if you later want automation; this guide stays **manual-only**.
