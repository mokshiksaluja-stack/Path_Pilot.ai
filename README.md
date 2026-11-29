# PathPilot AI

PathPilot turns a learning goal into a persisted, adaptive roadmap of short daily tasks. The application includes authenticated multi-agent roadmap generation, PostgreSQL progress and streak tracking, schedule rebalancing, Redis caching and rate limiting, milestone revision notes, and BullMQ notification jobs.

See the [production deployment guide](RAILWAY_DEPLOYMENT_GUIDE.md) for Railway settings, provider credentials, and staging checks.

## Architecture

| Service | Port | Responsibility |
| --- | ---: | --- |
| React client | 3000 | Roadmap generation, canvas, tasks, rebalance and notifications |
| API gateway | 5050 | JWT auth, rate limits, orchestration and reverse proxying |
| AI orchestrator | 5001 | LangGraph roadmap and notes agents with Gemini, Groq, OpenRouter, and optional xAI failover |
| Roadmap core | 5002 | Prisma/PostgreSQL users, goals, tasks, streaks and audit logs |
| Notification worker / scheduler | background | BullMQ delivery plus durable cron-based daily email scheduling |
| PostgreSQL / Redis | 5432 / 6379 | Durable state / cache and queue |

The primary generation flow is:

`client → POST /api/v1/goals/generate → gateway → AI orchestrator → gateway → core service → PostgreSQL → client`

This guarantees that a successful UI result is already persisted. Provider or persistence failures are returned to the UI; the client does not substitute mock roadmaps.

Fresh roadmap generation passes through four ordered specialists: Roadmap Architect, Task Decomposer, Resource Curator, and Schedule Reviewer. Cache hits intentionally reuse a previously approved result instead of spending four more model calls. A fifth, optional Milestone Notes Synthesizer runs only when a learner clicks **Create revision notes** after completing a milestone.

Every agent call uses the configured provider chain independently. The default order is `Gemini → Groq → OpenRouter Free`; missing credentials are skipped, transient failures place that provider on a short cooldown, and the next provider is tried automatically. Responses include a non-sensitive `providerTrace` with provider, model, outcome, latency, and fallback attempts.

The Gemini adapter calls Google's current REST structured-output API directly, so the service does not depend on the retired `google.generativeai` SDK.

Roadmap responses include measured cache diagnostics (`HIT`, `MISS_STORED`, or `MISS_NOT_STORED`), lookup latency, and a non-sensitive key fingerprint. Cached requests reopen an identical saved goal instead of creating another duplicate roadmap for the same user.

Each generated task has a specific written resource and a video option. Only the earliest incomplete learning day can be opened, and its scheduled date must have arrived; the same rule is enforced in both the UI and the core service.

## Configuration

Copy each service's `.env.example` to `.env`. Never commit the resulting files.

Required production values:

- `JWT_SECRET`: at least 32 random characters.
- `INTERNAL_SERVICE_TOKEN`: the same random value in the gateway and core service.
- At least one of `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, or `XAI_API_KEY`.
- `AI_PROVIDER_ORDER`: comma-separated failover order; default `gemini,groq,openrouter`. Add `xai` to use Grok.
- `AI_PROVIDER_COOLDOWN_SECONDS`: how long a quota-limited or unavailable provider is skipped; default 60 seconds.
- `DATABASE_URL` and `REDIS_URL`.
- `CORS_ORIGIN`: the exact client origin.

Use Resend or SMTP for live email. Without an email provider, queue processing and PostgreSQL audit logging record simulated delivery.

Automatic email reminders are registered as a durable BullMQ job scheduler. Configure `DAILY_REMINDER_CRON` (default `0 9 * * *`) and `REMINDER_TIMEZONE` (default `Asia/Kolkata`). Each run selects at most one due task per learner and uses a per-user/per-date job ID to prevent duplicate reminders.

Outside production, WhatsApp uses one of two explicit modes:

- `WHATSAPP_PROVIDER=mock` (default) simulates delivery and records the audit as `SIMULATED`.
- `WHATSAPP_PROVIDER=meta` sends through the Meta WhatsApp Cloud API. Set `META_WHATSAPP_PHONE_NUMBER_ID`, `META_WHATSAPP_ACCESS_TOKEN`, and optionally `META_GRAPH_API_VERSION` (defaults to `v27.0`).

For live WhatsApp, configure a Meta business app, WhatsApp sender number, permanent access token, and approved/opted-in recipients. Provider errors are retried by BullMQ and recorded as `FAILED`; mock jobs are never reported as delivered.

## Local setup

Prerequisites: Node.js 20+, Python 3.12, PostgreSQL 16, and Redis 7.

```bash
# Infrastructure
docker compose up -d postgres redis

# Database
cd roadmap-core-service
npm ci
npx prisma generate
npx prisma migrate deploy
npm run db:seed

# AI service
cd ../ai-orchestrator-service
python3.12 -m venv .venv
.venv/bin/pip install -r requirements.txt
```

Start each process in its own terminal:

```bash
cd roadmap-core-service && npm start
cd api-gateway && npm start
cd ai-orchestrator-service && .venv/bin/uvicorn main:app --host 0.0.0.0 --port 5001
cd notification-worker && npm start
cd notification-worker && npm run scheduler
cd client && npm run dev
```

Open `http://localhost:3000`. New learners can create an account from the first-roadmap flow and start with a zero-day streak. The seeded demo account remains available at `alex@pathpilot.ai` / `Password123!`.

## Containers

The complete stack has Dockerfiles and can be started from the repository root. Create a root `.env` from `.env.example`, set all required secrets, then run:

```bash
docker compose up --build
# Optional. Only run against a disposable local database because seeding resets its data.
docker compose exec -e ALLOW_DEMO_SEED=true roadmap-core npm run db:seed
```

The compose configuration refuses to start without the JWT and internal-service secrets. Configure at least one AI provider key before generating an uncached roadmap. The client remains at `http://localhost:3000`.

## Verification

Unit and contract checks:

```bash
npm test
npm --prefix client run build
cd roadmap-core-service && npx prisma validate
```

With all services running, the smoke test verifies health, invalid and valid login, zero-streak registration, goal retrieval, task completion idempotency, adaptive schedule persistence, notification validation and queue metrics:

```bash
npm run test:e2e
```

To include a real, uncached provider-chain generation and PostgreSQL persistence check:

```bash
RUN_LIVE_AI=1 npm run test:e2e
```

External notification delivery is disabled in the normal smoke test. To explicitly test a real email recipient, set both `RUN_NOTIFICATION_DELIVERY=1` and `TEST_NOTIFICATION_EMAIL`.

## Key API routes

- `POST /api/v1/auth/login`, `POST /api/v1/auth/register`, `GET /api/v1/auth/me`
- `POST /api/v1/goals/generate`
- `POST /api/v1/goals/:goalId/re-adapt`
- `POST /api/v1/goals/milestones/:milestoneId/notes`
- `GET /api/v1/core/users/:userId/goals`
- `GET /api/v1/core/goals/:goalId`
- `PATCH /api/v1/core/tasks/:taskId/complete`
- `POST /api/v1/notifications/enqueue`
- `GET /api/v1/notifications/queue-status`

All routes except login and registration require `Authorization: Bearer <JWT>`. Ownership is enforced in the core service using the authenticated user identity forwarded by the gateway.

## Operational notes

- Database changes are committed under `roadmap-core-service/prisma/migrations`; use `prisma migrate deploy` outside development.
- Redis cache failures degrade to uncached generation. Rate limiting intentionally fails open if Redis is unavailable so authentication and learning progress are not blocked.
- AI provider failures automatically advance through the configured chain. An error surfaces only after all configured providers fail; `/health` reports provider order, configuration, models, and cooldown state without exposing keys.
- Task completion is idempotent and uses one database transaction for task state, progress log and streak update. Future days return HTTP `423` until the prior work is complete and the scheduled date arrives.
- Schedule rebalancing preserves completed history, then repacks only incomplete tasks against the learner's new daily minute capacity and updates the persisted target date and roadmap duration.
- BullMQ retries delivery three times with exponential backoff. Successful delivery is written to `notification_logs`.
