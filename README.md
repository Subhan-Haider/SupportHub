# SupportHub — Production Self-Hosted Customer Support & Ticket Platform

Hosted at: **[https://support.subhanh.com](https://support.subhanh.com)**

SupportHub is a complete, production-ready, self-hosted customer support and contact management platform. It provides a frictionless public contact experience (no registration required for visitors) paired with a high-performance administrator dashboard that manages multiple websites, Android apps, and services under one centralized backend.

---

## 1. System Architecture

```mermaid
flowchart TD
    Visitor[Public Visitor / Android App] -->|HTTPS POST| PublicForm[Contact Form / REST API]
    PublicForm -->|X-Project-Key| SupportBackend[SupportHub Backend API]
    
    subgraph SupportHub Platform
        SupportBackend --> AuthEngine[LootOps Identity Gateway]
        SupportBackend --> DB[(PostgreSQL 16 / Prisma)]
        SupportBackend --> EmailEngine[Email Provider Adapter]
        SupportBackend --> AttachmentStorage[Private Disk Storage]
        SupportBackend --> AutomationRules[Automation Engine]
        
        AdminDashboard[React + Tailwind Admin Dashboard] -->|JWT Session / HttpOnly Cookie| SupportBackend
    end

    AuthEngine -->|Verify Credentials| LootOps[https://server.lootops.me]
    EmailEngine -->|SMTP / Gmail / Resend / SES| MailServer[Customer & Admin Inboxes]
```

### Technology Stack
- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS, Lucide React, React Router v7, TanStack Query, React Hook Form, Zod.
- **Backend**: Node.js, Express.js REST API, TypeScript, Prisma ORM 5.
- **Database**: PostgreSQL 16 (with instant SQLite switch mode for zero-dependency local testing).
- **Email Delivery**: Nodemailer, SMTP, Gmail integration, Resend, SendGrid, Amazon SES adapters with AES-256-GCM credential encryption.
- **Authentication**: Existing external LootOps SSO (`https://server.lootops.me`) with local role mapping and allowlist.
- **Deployment**: Docker, Docker Compose, Nginx Reverse Proxy with Let's Encrypt SSL.

---

## 2. Application Routes

### Public Routes
- `/` — Centered, professional "Get in Touch" contact form with optional file attachments (drag & drop), honeypot spam protection, and rate limiting.
- `/success` — Confirmation screen with unique ticket reference (e.g. `TKT-20261031-0001`).
- `/ticket/:reference` — Secure customer ticket tracking and conversation portal (requires 6-digit email OTP verification; internal staff notes are strictly hidden).
- `/knowledge` — Public knowledge base and guides with helpful voting.
- `/privacy` — Privacy policy.
- `/terms` — Terms of service.

### Admin Dashboard Routes
- `/admin` — Professional administrator login (authenticates against `server.lootops.me`).
- `/admin/dashboard` — SaaS analytics dashboard with real KPI metrics, volume trends, SLA response times, and recent activity.
- `/admin/tickets` — Complete ticket management table with search, status/priority/project filters, sorting, bulk actions, and CSV export.
- `/admin/tickets/:id` — Conversation thread, customer details, public reply editor (sends real email), internal private notes, tag manager.
- `/admin/inbox` — Two-panel dedicated support inbox.
- `/admin/customers` — Customer directory with ticket histories, customer notes, address blocking, and CSV export.
- `/admin/projects` — Multi-project manager (create projects, rotate publishable keys `pk_...` and secrets `sk_...`).
- `/admin/email-templates` — Email template manager with 11 event templates and 4 visual themes (Minimal Light, Modern Business, Premium Dark, Corporate Blue).
- `/admin/email-providers` — Add/edit SMTP, Gmail, Resend, SendGrid, and SES adapters with live test connection and delivery logs.
- `/admin/automation` — Automated routing, auto-tagging, priority escalation, and reminder rules.
- `/admin/knowledge-base` — Knowledge base article authoring.
- `/admin/team` — Staff member role and external LootOps UID mapping.
- `/admin/analytics` — Deep calculated analytics, agent performance breakdown, and reports.
- `/admin/activity` — Immutable administrator audit logs.
- `/admin/api` — Interactive REST API documentation and copyable code snippets for React, HTML, Android Kotlin, and cURL.
- `/admin/settings` — System-wide platform settings, upload limits, and spam protection thresholds.

---

## 3. External LootOps Authentication Integration

SupportHub leverages the existing LootOps identity service:
- **Base URL**: `https://server.lootops.me`
- **Login Endpoint**: `POST /auth/login`
- **Profile Verification**: `GET /auth/me` with `Authorization: Bearer <token>`
- **Password Reset**: `POST /auth/forgot-password`

### Security Enforcement
1. **Server-Side Allowlist**: Only users matching `ADMIN_ALLOWED_ROLES` (e.g. `admin,superadmin,owner,support`) or the `INITIAL_SUPERADMIN_EMAIL` are granted access.
2. **Local Permission Mapping**: Permissions (`super_admin`, `admin`, `support_agent`, `read_only`) and project assignments are managed independently inside SupportHub.
3. **Session Cookies**: Authenticated sessions issue an encrypted SupportHub JWT stored in a secure HttpOnly cookie.

---

## 4. External Website & Android Integration

Any web application or mobile app can submit tickets directly into SupportHub using publishable project keys.

### Example: React / Next.js
```javascript
const response = await fetch("https://support.subhanh.com/api/v1/tickets", {
  method: "POST",
  headers: {
    "Content-Type": "application/json",
    "X-Project-Key": "pk_live_supporthub_primary_9021"
  },
  body: JSON.stringify({
    name: "John Doe",
    email: "john@example.com",
    subject: "Website question",
    description: "I need help with my account.",
    category: "Technical Issue"
  })
});

const result = await response.json();
console.log("Created Ticket Reference:", result.reference);
```

### Example: Android Kotlin (OkHttp)
```kotlin
val payload = JSONObject().apply {
    put("name", "Alex Rivera")
    put("email", "alex@example.com")
    put("subject", "Android Build Bug")
    put("description", "Error code 4012 during sync.")
}

val request = Request.Builder()
    .url("https://support.subhanh.com/api/v1/tickets")
    .addHeader("Content-Type", "application/json")
    .addHeader("X-Project-Key", "pk_live_lootdrop_app_9921")
    .post(payload.toString().toRequestBody("application/json".toMediaType()))
    .build()

val response = client.newCall(request).execute()
```

---

## 5. Production Deployment

### 1. Configure DNS
Add an `A` record pointing `support.subhanh.com` to your server's public IP address.

### 2. Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```
Fill in your database credentials, session secrets, and SMTP configuration:
```ini
DATABASE_URL="postgresql://postgres:secure_password@db:5432/supporthub?schema=public"
POSTGRES_PASSWORD="secure_password"
SESSION_SECRET="generate_32_char_random_secret_here"
ENCRYPTION_KEY="generate_64_hex_chars_here_for_aes_256_gcm"
AUTH_API_URL="https://server.lootops.me"
ADMIN_ALLOWED_ROLES="admin,superadmin,owner,support"
INITIAL_SUPERADMIN_EMAIL="admin@lootops.me"
```

### 3. Launch with Docker Compose
```bash
docker compose up -d --build
```
This starts:
- PostgreSQL 16 on port 5432
- SupportHub Backend API on port 4000
- SupportHub Frontend on port 8080
- Optional Redis on port 6379

### 4. Nginx Reverse Proxy & SSL Setup
Copy `nginx/support.subhanh.com.conf` to `/etc/nginx/sites-available/support.subhanh.com.conf`:
```bash
sudo ln -s /etc/nginx/sites-available/support.subhanh.com.conf /etc/nginx/sites-enabled/
sudo certbot --nginx -d support.subhanh.com
sudo nginx -t && sudo systemctl reload nginx
```

---

## 6. Local Development Quickstart

1. **Install dependencies**:
   ```bash
   npm run install:all
   ```

2. **Initialize Database** (Pre-seeded with rich sample tickets, projects, and templates):
   ```bash
   npm run db:switch:sqlite
   npm run db:push
   npm run db:seed
   ```

3. **Start Development Servers**:
   - Backend:
     ```bash
     npm run dev:backend
     ```
     API runs on `http://localhost:4000`
   - Frontend:
     ```bash
     npm run dev:frontend
     ```
     Client runs on `http://localhost:5173`

4. **Sign In**:
   - URL: `http://localhost:5173/admin`
   - Email: `admin@lootops.me`
   - Password: `admin123` (or your LootOps password)

---

## 7. Database Backup and Restore

### Automated PostgreSQL Backup
```bash
docker exec -t supporthub_postgres pg_dump -U postgres -d supporthub -F c -b -v -f /tmp/supporthub_backup.dump
docker cp supporthub_postgres:/tmp/supporthub_backup.dump ./backups/supporthub_$(date +%Y%m%d_%H%M%S).dump
```

### Restore Database
```bash
docker cp ./backups/supporthub_backup.dump supporthub_postgres:/tmp/restore.dump
docker exec -t supporthub_postgres pg_restore -U postgres -d supporthub -v /tmp/restore.dump
```
