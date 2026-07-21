# Deployment Guide

## Port Configuration

By default, the application runs on **port 3003**. You can change this by setting the `PORT` variable in `.env`:

```env
PORT=3003
```

The app respects `PORT` in the following order of precedence:
1. Command-line flag: `npm start -- -p 8080`
2. `PORT` variable in `.env`
3. `PORT` environment variable
4. Default: `3003`

---

## Prerequisites

- **Ubuntu 22.04+** / Debian 12+ (or any Linux VPS)
- **Node.js 20+** (LTS)
- **PostgreSQL 16+**
- **nginx** (recommended for reverse proxy)
- **Git**

---

## 1. Install System Dependencies

```bash
# Node.js 22.x LTS
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo bash -
sudo apt install -y nodejs

# Verify
node -v
npm -v

# PostgreSQL
sudo apt install -y postgresql postgresql-contrib
sudo systemctl enable --now postgresql

# nginx (optional — for reverse proxy)
sudo apt install -y nginx

# PM2 (recommended for process management)
sudo npm i -g pm2
```

---

## 2. Clone the Repository

```bash
sudo mkdir -p /opt
sudo chown $USER:$USER /opt
git clone <your-repo-url> /opt/kswms
cd /opt/kswms
```

---

## 3. Install Project Dependencies

```bash
npm install
```

This runs `prisma generate` automatically via the `postinstall` script.

---

## 4. Environment Variables

Create `/opt/kswms/.env`:

```env
# Database
DATABASE_URL="postgresql://kswms:YOUR_PASSWORD@localhost:5432/kswms?schema=public"

# Auth — generate with: openssl rand -hex 64
JWT_SECRET="replace-with-a-strong-random-secret"

# App
PORT=3003
NEXT_PUBLIC_BASE_URL="https://your-domain.com"

# Stripe (optional — leave empty if not used)
STRIPE_SECRET_KEY=""
STRIPE_WEBHOOK_SECRET=""
```

> ⚠️ **JWT_SECRET**: Generate a strong secret:
> ```bash
> openssl rand -hex 64
> ```

---

## 5. Database Setup

### 5.1 Create PostgreSQL User & Database

```bash
sudo -u postgres createuser kswms --pwprompt
# Enter password when prompted — must match the one in DATABASE_URL

sudo -u postgres createdb kswms -O kswms
```

### 5.2 Push Schema & Seed

```bash
# Generate Prisma client
npx prisma generate

# Push the Prisma schema to your database (creates/updates tables)
npx prisma db push

# Seed with initial data (SuperAdmin, sample business, outlets, registers, staff, services)
npm run prisma:seed
```

> ⚠️ The seed script uses upserts — safe to run multiple times. Existing data with matching unique keys will be updated, not duplicated.

### 5.3 SSE (Real-Time Parked Bills)

The parked bills system uses Server-Sent Events for real-time sync across registers. No additional configuration is needed — SSE endpoints are standard Next.js API routes. Ensure your reverse proxy (nginx) does not buffer SSE responses:

```nginx
location /api/admin/bills/events {
    proxy_pass http://127.0.0.1:3003;
    proxy_buffering off;
    proxy_cache off;
    proxy_http_version 1.1;
    proxy_set_header Connection '';
    chunked_transfer_encoding off;
}
```

---

## 6. Build the Application

```bash
npm run build
```

This produces an optimized production build in the `.next/` folder.

---

## 7. Start the Application

The app listens on **port 3003** by default (configurable via `PORT` in `.env`). All process managers below use this port.

### Option A: PM2 (Recommended)

```bash
# Start with PM2 — reads PORT from .env automatically
pm2 start npm --name kswms -- start

# Save the process list so it restarts on reboot
pm2 save

# Configure PM2 to start on system boot
pm2 startup
```

### Option B: systemd

Create `/etc/systemd/system/kswms.service`:

```ini
[Unit]
Description=KSWMS — Salon Management System
After=network.target postgresql.service

[Service]
Type=exec
WorkingDirectory=/opt/kswms
ExecStart=/usr/bin/npm start
Environment=NODE_ENV=production
Restart=always
RestartSec=5
User=kswms

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now kswms

# Check status
sudo systemctl status kswms

# View logs
sudo journalctl -u kswms -f
```

### Option C: Direct (for testing)

```bash
npm start
# Listening on http://localhost:3003
```

---

## 8. Reverse Proxy with nginx

### 8.1 Configure Site

Create `/etc/nginx/sites-available/kswms`:

```nginx
server {
    listen 80;
    server_name kswms.cloud www.kswms.cloud;

    # Redirect www to non-www (optional)
    # return 301 https://$server_name$request_uri;

    location / {
        proxy_pass http://127.0.0.1:3003;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Increase body size for gallery uploads
    client_max_body_size 10M;
}
```

> Change `3003` to your custom port if you changed `PORT` in `.env`.

### 8.2 Enable & Reload

```bash
sudo ln -s /etc/nginx/sites-available/kswms /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
```

---

## 9. SSL with Let's Encrypt

```bash
sudo apt install -y certbot python3-certbot-nginx

# Obtain and install certificate (modifies nginx config)
sudo certbot --nginx -d kswms.cloud -d www.kswms.cloud

# Verify auto-renewal
sudo certbot renew --dry-run
```

After this, your site will be available at **https://your-domain.com**.

---

## 10. Verifying the Deployment

| Check | Command / URL |
|---|---|
| App is running | `curl -I http://127.0.0.1:3003` |
| Public homepage | `https://your-domain.com` |
| Admin login | `https://your-domain.com/admin/login` |
| SuperAdmin login | `https://your-domain.com/superadmin/login` |
| Embed widget | `https://your-domain.com/embed` |

---

## 11. Updating the Application

```bash
cd /opt/kswms

# Pull latest code
git pull

# Install any new dependencies
npm install

# Apply database schema changes (if any)
npx prisma db push

# Regenerate Prisma client (runs automatically on install)
npx prisma generate

# Rebuild
npm run build

# Restart
pm2 restart kswms
# OR
sudo systemctl restart kswms
```

---

## 12. Monitoring & Logs

### PM2
```bash
pm2 logs kswms          # Tail logs
pm2 monit               # Dashboard (CPU, memory, requests)
pm2 status              # Process list
```

### systemd
```bash
sudo journalctl -u kswms -f -n 100
```

### nginx
```bash
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log
```

---

## 13. Troubleshooting

### Port already in use
```bash
# Find what's using port 3003
sudo lsof -i :3003

# Kill the process
sudo kill -9 <PID>
```

### Database connection refused
```bash
# Ensure PostgreSQL is running
sudo systemctl status postgresql

# Test connection
psql -U kswms -d kswms -h localhost
```

### 502 Bad Gateway (nginx)
- The app is not running → restart it (`pm2 restart kswms` / `sudo systemctl restart kswms`)
- Port mismatch → verify `PORT` in `.env` matches `proxy_pass` in nginx config

### Build errors
```bash
# Clear Next.js cache and rebuild
rm -rf .next
npm run build
```

---

## 14. Security Checklist

- [ ] `JWT_SECRET` is a strong random value (64+ hex chars)
- [ ] Database password is strong and unique
- [ ] PostgreSQL is not exposed to the internet (listen on `127.0.0.1`)
- [ ] nginx is the only public-facing service
- [ ] SSL certificate is active and auto-renewing
- [ ] Regular backups of the database configured
- [ ] File upload size limited (`client_max_body_size` in nginx)
- [ ] HTTPS only (consider HSTS in nginx)
- [ ] `.env` file has restricted permissions: `chmod 600 .env`

---

## 15. Environment Variables Reference

| Variable | Required | Default | Description |
|---|---|---|---|
| `DATABASE_URL` | Yes | — | PostgreSQL connection string |
| `JWT_SECRET` | Yes | — | Secret key for signing JWT tokens |
| `PORT` | No | `3003` | Port the app listens on |
| `NEXT_PUBLIC_BASE_URL` | No | — | Public-facing base URL |
| `STRIPE_SECRET_KEY` | No | — | Stripe API secret key |
| `STRIPE_WEBHOOK_SECRET` | No | — | Stripe webhook signing secret |
