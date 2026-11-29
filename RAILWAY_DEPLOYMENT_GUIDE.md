# 🚂 PathPilot AI — Railway Microservices Deployment Guide

This guide details the complete, production-grade deployment procedure for **PathPilot AI** on [Railway](https://railway.app/).

The repository is structured with dedicated **isolated service branches** for zero-configuration, 1-click deployments, as well as a unified **`main`** branch for monorepo tracking.

---

## 🏗️ Architecture & Branch Mapping

| Microservice | GitHub Branch | Tech Stack | Exposed Port | Railway Builder |
| :--- | :--- | :--- | :--- | :--- |
| **API Gateway** | `service/api-gateway` | Node.js 20, Express, JWT, Redis Rate Limiter | `5050` / `$PORT` | Dockerfile |
| **AI Orchestrator** | `service/ai-orchestrator` | Python 3.12, FastAPI, LangGraph, Gemini 3.5 | `5001` / `$PORT` | Dockerfile |
| **Roadmap Core** | `service/roadmap-core` | Node.js 20, Express, Prisma ORM, PostgreSQL | `5002` / `$PORT` | Dockerfile |
| **Notification Worker** | `service/notification-worker`| Node.js 20, BullMQ, Google SMTP TLS | Background Worker | Dockerfile |
| **Client Frontend** | `service/client-frontend` | React 18, Vite, Tailwind CSS, Nginx | `80` / `$PORT` | Dockerfile |
| **Unified Master** | `main` | All Services & Local Docker-Compose | — | Monorepo / Compose |

---

## 🚀 Quick-Start Railway Deployment Procedure

### Step 1: Create a Railway Project
1. Go to [Railway Dashboard](https://railway.app/dashboard) and click **"New Project"**.
2. Select **"Provision PostgreSQL"** to provision a managed PostgreSQL 16 database.
3. In the same project canvas, click **"New" ⟶ "Database" ⟶ "Add Redis"** to provision a managed Redis 7 instance.

---

### Step 2: Deploy Backend Microservices (Branch by Branch)

#### 1. Deploy Roadmap Core Service
- Click **"New" ⟶ "GitHub Repo"** ⟶ Select `Path_Pilot.ai`.
- Select Branch: **`service/roadmap-core`**.
- In the service **Variables** tab, add:
  ```env
  DATABASE_URL=${{Postgres.DATABASE_URL}}
  PORT=5002
  NODE_ENV=production
  INTERNAL_SERVICE_TOKEN=<your-32-char-secure-token>
  ```
- Railway automatically runs `prisma migrate deploy` on startup.

#### 2. Deploy AI Orchestrator Service
- Click **"New" ⟶ "GitHub Repo"** ⟶ Select `Path_Pilot.ai`.
- Select Branch: **`service/ai-orchestrator`**.
- In the service **Variables** tab, add:
  ```env
  PORT=5001
  ENVIRONMENT=production
  GEMINI_API_KEY=<your-google-gemini-api-key>
  GEMINI_MODEL=gemini-3.5-flash-lite
  REDIS_URL=${{Redis.REDIS_URL}}
  CACHE_TTL_SECONDS=604800
  INTERNAL_SERVICE_TOKEN=<your-32-char-secure-token>
  ```

#### 3. Deploy Notification Worker
- Click **"New" ⟶ "GitHub Repo"** ⟶ Select `Path_Pilot.ai`.
- Select Branch: **`service/notification-worker`**.
- In the service **Variables** tab, add:
  ```env
  NODE_ENV=production
  REDIS_URL=${{Redis.REDIS_URL}}
  SMTP_HOST=smtp.gmail.com
  SMTP_PORT=465
  SMTP_SECURE=true
  SMTP_USER=<your-gmail-address>
  SMTP_PASS=<your-google-app-password>
  EMAIL_FROM="PathPilot AI <support@pathpilot.ai>"
  INTERNAL_SERVICE_TOKEN=<your-32-char-secure-token>
  ```

#### 4. Deploy API Gateway
- Click **"New" ⟶ "GitHub Repo"** ⟶ Select `Path_Pilot.ai`.
- Select Branch: **`service/api-gateway`**.
- In the service **Variables** tab, add:
  ```env
  PORT=5050
  NODE_ENV=production
  JWT_SECRET=<your-32-char-jwt-secret>
  JWT_EXPIRES_IN=7d
  INTERNAL_SERVICE_TOKEN=<your-32-char-secure-token>
  REDIS_URL=${{Redis.REDIS_URL}}
  AI_SERVICE_URL=http://${{ai-orchestrator.RAILWAY_PRIVATE_DOMAIN}}:5001
  CORE_SERVICE_URL=http://${{roadmap-core.RAILWAY_PRIVATE_DOMAIN}}:5002
  CORS_ORIGIN=*
  ```
- Under **Settings ⟶ Networking**, click **"Generate Domain"** (e.g. `pathpilot-api-production.up.railway.app`).

#### 5. Deploy Client Frontend
- Click **"New" ⟶ "GitHub Repo"** ⟶ Select `Path_Pilot.ai`.
- Select Branch: **`service/client-frontend`**.
- In the service **Variables** tab, add:
  ```env
  VITE_API_GATEWAY_URL=https://<your-generated-gateway-domain>.up.railway.app
  ```
- Under **Settings ⟶ Networking**, click **"Generate Domain"** (e.g. `pathpilot.up.railway.app`).

---

## 🔒 Security & Best Practices
1. **Private Networking**: Use Railway Private Domains (`.railway.internal`) for inter-service communication between API Gateway, AI Orchestrator, Core Service, and Redis to minimize public exposure.
2. **Zero Orphaned Containers**: Each service has custom `SIGTERM` / `SIGINT` handlers that safely drain connection pools before shutting down.
3. **Database Migrations**: `prisma migrate deploy` runs as part of the container entrypoint in `service/roadmap-core` ensuring schema is always up to date.
