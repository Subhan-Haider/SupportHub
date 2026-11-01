# SupportHub - Production Unified Single-Domain Customer Support Platform

Hosted at: **[https://support.subhanh.com](https://support.subhanh.com)**

SupportHub is an enterprise-grade, self-hosted customer support and ticket management platform. It operates under a **single unified domain architecture** (`https://support.subhanh.com`) where Nginx serves as the reverse proxy and high-performance static file web server, hosting both the React SPA frontend and the Node.js Express API with zero subdomain fragmentation and zero route conflicts.

---

## 1. Single-Domain Architecture (`https://support.subhanh.com`)

```mermaid
flowchart TD
    Client[Browser / Visitor / Mobile App] -->|HTTPS :443| Nginx[Nginx Reverse Proxy & Static Web Server]

    subgraph Host / Docker Network [Private Internal Network - No Public DB/Redis Ports]
        Nginx -->|/assets/* & Static Files| StaticDist[Directly Served: frontend/dist]
        Nginx -->|SPA Routes /, /admin, /ticket/*| ReactRouter[React Router Fallback: index.html]
        Nginx -->|/api/v1/*, /api/docs, /api/health| Backend[Backend API :4000 Express + Node.js]

        Backend --> DB[(PostgreSQL 16 - Port 5432 Internal Only)]
        Backend --> RedisCache[(Redis 7 - Port 6379 Internal Only)]
        Backend --> Storage[Local File Uploads /app/uploads]
    end

    Backend -->|SSO Verification| LootOps[https://server.lootops.me]
    Backend -->|Transactional SMTP / 3-Day OTP| MailServer[Customer & Admin Inboxes]
```

### Key Architectural Standards
1. **Single Public Domain**: Both frontend and backend live strictly under `https://support.subhanh.com`. No separate `api.subhanh.com` or `app.subhanh.com` subdomains.
2. **Direct Static Serving**: Nginx directly serves the production frontend bundle (`frontend/dist`) with gzip compression and 1-year immutable caching on hashed assets.
3. **Internalized Backend**: The Node.js Express API runs internally on port `4000` (listening on `127.0.0.1` or the private Docker bridge network). Port 4000 is **never** exposed to the public internet.
4. **Internalized Database & Cache**: PostgreSQL (port 5432) and Redis (port 6379) are strictly bound to internal networks with passwords. No public port mapping.
5. **Relative API Calls**: The frontend uses relative URLs (e.g. `/api/v1/tickets`, `/api/v1/auth/login`) so cookies and CORS remain frictionless in all environments.
6. **3-Day Persistent Sessions**: Customer email OTP verification issues 72-hour authentication cookies (`supporthub_tkt_{ref}`) allowing returning visitors to view tickets without re-verifying.

---

## 2. URL & Route Mapping

Nginx routes incoming traffic by prefix so frontend and backend routes never conflict:

| Route Pattern | Target Service | Handler / Purpose |
| :--- | :--- | :--- |
| `/` | Frontend SPA | Public "Get in Touch" contact form with drag-and-drop attachments |
| `/success` | Frontend SPA | Submission confirmation with unique reference (e.g. `TKT-20261031-0001`) |
| `/ticket/:reference` | Frontend SPA | Customer ticket tracking portal & conversation thread (3-day cookie access) |
| `/ticket/lookup` | Frontend SPA | Reference lookup & 6-digit email OTP verification |
| `/privacy` | Frontend SPA | Privacy Policy |
| `/terms` | Frontend SPA | Terms of Service |
| `/admin` | Frontend SPA | Administrator Login portal |
| `/admin/dashboard` | Frontend SPA | SaaS KPI metrics, ticket volume charts, response times |
| `/admin/tickets` | Frontend SPA | Search, filters, bulk operations, CSV export |
| `/admin/tickets/:id` | Frontend SPA | Conversation thread, customer details, public reply, internal notes |
| `/admin/inbox` | Frontend SPA | Split-pane high-volume agent inbox |
| `/admin/customers` | Frontend SPA | Customer profiles, ticket history, blocking |
| `/admin/projects` | Frontend SPA | Multi-project API keys (`pk_live_...`, `sk_live_...`) |
| `/admin/email-templates` | Frontend SPA | 11 transactional email templates with live preview |
| `/admin/email-providers` | Frontend SPA | SMTP, Gmail, Resend, SendGrid, Amazon SES config |
| `/admin/automation` | Frontend SPA | SLA escalation, auto-tagging, routing rules |
| `/admin/settings` | Frontend SPA | Brand identity, system settings |
| `/assets/*` | Nginx Static | Direct static file cache (`Cache-Control: public, max-age=31536000, immutable`) |
| `/api/v1/*` | Backend :4000 | Production REST API (Tickets, Auth, Projects, Messages, Attachments) |
| `/api/docs` | Backend :4000 | Interactive OpenAPI 3.0 Swagger UI documentation |
| `/api/health` | Backend :4000 | Docker & uptime monitoring health check |

---

## 3. Production Deployment with Docker Compose (Recommended)

### Prerequisites
- Linux VPS (Ubuntu 22.04 / 24.04 LTS or Debian 12 recommended)
- Docker Engine v24+ and Docker Compose v2+
- DNS `A` record pointing `support.subhanh.com` to your server's public IP

### Step 1: Clone Repository & Configure Environment
```bash
git clone https://github.com/subhanh/support.git /var/www/supporthub
cd /var/www/supporthub

# Create production environment file from template
cp .env.example .env
```

Edit `.env` and configure your credentials:
```bash
nano .env
```
Generate secure random keys for `SESSION_SECRET` and `ENCRYPTION_KEY`:
```bash
# 32-character secret for session signing:
openssl rand -hex 32

# 64-hex-character secret for AES-256 database credential encryption:
openssl rand -hex 32
```

### Step 2: Initial Let's Encrypt SSL Certificate Setup
Before running the full HTTPS container, obtain your initial certificate using Certbot:
```bash
# 1. Temporarily create webroot folder for ACME challenge
mkdir -p /var/www/certbot

# 2. Run certbot in standalone mode or webroot
sudo docker run -it --rm --name certbot \
  -v "supporthub_certbot_conf:/etc/letsencrypt" \
  -v "supporthub_certbot_www:/var/www/certbot" \
  -p 80:80 \
  certbot/certbot certonly --standalone \
  -d support.subhanh.com \
  --email support@subhan.tech \
  --agree-tos --no-eff-email
```

### Step 3: Build & Launch Docker Stack
```bash
docker compose up -d --build
```
This automatically:
1. Compiles the React + Vite frontend bundle inside the `nginx` container and serves it directly.
2. Compiles TypeScript and runs database migrations on PostgreSQL inside `backend`.
3. Launches PostgreSQL 16 and Redis 7 on private internal networks.
4. Starts automated Let's Encrypt renewal through `certbot`.

Verify running containers:
```bash
docker compose ps
```

### Step 4: Seed Initial Administrator & Default Data
```bash
docker compose exec backend npx ts-node prisma/seed.ts
```

Access SupportHub at: **`https://support.subhanh.com`**

---

## 4. Standalone Host Nginx + Node.js Deployment (Alternative)

If you prefer running Nginx on the host operating system with PM2:

### Step 1: Install Dependencies & Build Applications
```bash
cd /var/www/supporthub

# 1. Build Frontend
cd frontend
npm ci
npm run build
# Output is located at /var/www/supporthub/frontend/dist

# 2. Build Backend
cd ../backend
npm ci
node scripts/switch-db.js postgres
npx prisma generate
npm run build
# Output is located at /var/www/supporthub/backend/dist
```

### Step 2: Run Database Migrations
```bash
cd /var/www/supporthub/backend
npx prisma db push
npx ts-node prisma/seed.ts
```

### Step 3: Start Backend with PM2
```bash
sudo npm install -g pm2
pm2 start dist/server.js --name "supporthub-api"
pm2 save
pm2 startup
```

### Step 4: Configure Host Nginx & Let's Encrypt
```bash
# Copy host Nginx configuration
sudo cp /var/www/supporthub/nginx/support.subhanh.com.host.conf /etc/nginx/sites-available/support.subhanh.com.conf
sudo ln -s /etc/nginx/sites-available/support.subhanh.com.conf /etc/nginx/sites-enabled/

# Issue Let's Encrypt SSL certificate
sudo certbot --nginx -d support.subhanh.com

# Test and reload Nginx
sudo nginx -t
sudo systemctl reload nginx
```

---

## 5. Security & Production Hardening

### Nginx Security Headers
Every response from `https://support.subhanh.com` includes strict production headers:
```nginx
add_header X-Frame-Options "SAMEORIGIN" always;
add_header X-Content-Type-Options "nosniff" always;
add_header X-XSS-Protection "1; mode=block" always;
add_header Referrer-Policy "strict-origin-when-cross-origin" always;
add_header Strict-Transport-Security "max-age=63072000; includeSubDomains; preload" always;
```

### Upload Protection & Size Limits
- Nginx allows file uploads up to `50M` (`client_max_body_size 50M;`).
- Backend Multer middleware limits individual attachments to `15MB` with maximum `5` files per submission.
- File extensions are restricted to: `.png, .jpg, .jpeg, .webp, .pdf, .txt, .docx, .zip`.
- Stored uploads use cryptographically randomized UUID names and are served exclusively via the authenticated `/api/v1/attachments/:id` endpoint.

### Internal Database Privacy
PostgreSQL and Redis services have **no exposed ports** to the host. They are accessible exclusively via internal Docker network hostnames (`db:5432` and `redis:6379`).

---

## 6. Maintenance, Backups & Operations

### Database Backup
Run a compressed backup of the PostgreSQL database:
```bash
docker exec -t supporthub_postgres pg_dump -U postgres -d supporthub -F c -b -v -f /tmp/backup.dump
docker cp supporthub_postgres:/tmp/backup.dump ./backups/supporthub_$(date +%Y%m%d_%H%M%S).dump
docker exec -t supporthub_postgres rm /tmp/backup.dump
```

#### Automated Daily Backup Cron Job
Add to `crontab -e`:
```bash
0 2 * * * cd /var/www/supporthub && mkdir -p backups && docker exec -t supporthub_postgres pg_dump -U postgres -d supporthub -F c -b -f /tmp/db.dump && docker cp supporthub_postgres:/tmp/db.dump ./backups/supporthub_$(date +\%Y\%m\%d).dump && find ./backups -type f -mtime +30 -delete
```

### Database Restore
```bash
docker cp ./backups/supporthub_20261101.dump supporthub_postgres:/tmp/restore.dump
docker exec -t supporthub_postgres pg_restore -U postgres -d supporthub -v /tmp/restore.dump
docker exec -t supporthub_postgres rm /tmp/restore.dump
```

### Zero-Downtime Application Restart
```bash
# Pull new git updates
git pull origin master

# Rebuild frontend and backend containers
docker compose up -d --build --no-deps backend nginx
```

### Inspect Container Logs
```bash
# Nginx access & error logs
docker compose logs -f nginx

# Backend API logs
docker compose logs -f backend

# PostgreSQL logs
docker compose logs -f db
```

---

## 7. Interactive API Documentation

SupportHub provides complete interactive OpenAPI documentation:
- **Interactive Swagger UI**: `https://support.subhanh.com/api/docs`
- **Machine-Readable OpenAPI Spec**: `https://support.subhanh.com/api/v1/docs`

External websites, mobile applications, and backend systems can integrate with SupportHub by submitting tickets to `POST https://support.subhanh.com/api/v1/tickets` using their project's publishable API key (`X-Project-Key`).
