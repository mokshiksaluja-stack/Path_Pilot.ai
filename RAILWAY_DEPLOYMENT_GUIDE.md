# Deploy PathPilot on Railway

Use one GitHub source branch for every service. Deploy the review branch to staging and point production at `main` after merge. The existing `service/*` branches are snapshots and do not receive monorepo changes automatically.

## 1. Create the services

Create a Railway project with PostgreSQL and Redis named `Postgres` and `Redis`. Keep their public endpoints disabled. Use persistent Redis with `maxmemory-policy=noeviction` for BullMQ and enable PostgreSQL backups. Disable Serverless sleep for the gateway, core, AI, and reminder processes.

Connect the same GitHub repository and source branch for all six application services. In Railway Settings, set both the service root directory and the repository-relative config path. [Railway monorepo documentation](https://docs.railway.com/deployments/monorepo)

| Service name | Root directory | Railway config path | Port |
| --- | --- | --- | --- |
| roadmap-core | `/roadmap-core-service` | `/roadmap-core-service/railway.json` | 5002, private |
| ai-orchestrator | `/ai-orchestrator-service` | `/ai-orchestrator-service/railway.json` | 5001, private |
| api-gateway | `/api-gateway` | `/api-gateway/railway.json` | 5050, public |
| notification-worker | `/notification-worker` | `/notification-worker/railway.json` | Background |
| notification-scheduler | `/notification-worker` | `/notification-worker/railway.scheduler.json` | Background |
| client | `/client` | `/client/railway.json` | 80, public |

Generate HTTPS domains for the gateway and client. Use the provided domains or your custom domains. Connect the PostgreSQL and Redis private URLs using Railway reference variables. Run `openssl rand -hex 32` twice to generate a JWT secret and a separate internal service token. Enter credentials in Railway Variables.

## 2. Set variables

Each row lists the service’s runtime variables except for the client API URL, which is consumed during build. Replace angle-bracket placeholders and adjust Railway references if you use different service names.

| Service | Required or recommended variables |
| --- | --- |
| roadmap-core | `PORT=5002`, `NODE_ENV=production`, `DATABASE_URL=${{Postgres.DATABASE_URL}}`, `INTERNAL_SERVICE_TOKEN=<shared token>` |
| ai-orchestrator | `PORT=5001`, `ENVIRONMENT=production`, `HOST=::`, `REDIS_URL=${{Redis.REDIS_URL}}`, `AI_PROVIDER_ORDER=gemini,groq,openrouter`, one matching provider key minimum |
| api-gateway | `PORT=5050`, `NODE_ENV=production`, `CORS_ORIGIN=https://<client domain>`, `JWT_SECRET=<JWT secret>`, `INTERNAL_SERVICE_TOKEN=<shared token>`, `REDIS_URL=${{Redis.REDIS_URL}}`, `AI_SERVICE_URL=http://${{ai-orchestrator.RAILWAY_PRIVATE_DOMAIN}}:5001`, `CORE_SERVICE_URL=http://${{roadmap-core.RAILWAY_PRIVATE_DOMAIN}}:5002`, `TRUST_PROXY_HOPS=1` for Railway's direct ingress |
| notification-worker | `REDIS_URL=${{Redis.REDIS_URL}}`, `CORE_SERVICE_URL=http://${{roadmap-core.RAILWAY_PRIVATE_DOMAIN}}:5002`, `INTERNAL_SERVICE_TOKEN=<shared token>`, `WHATSAPP_PROVIDER=mock` |
| notification-scheduler | `REDIS_URL=${{Redis.REDIS_URL}}`, `DAILY_REMINDER_CRON=0 9 * * *`, `REMINDER_TIMEZONE=Asia/Kolkata` |
| client | `PORT=80`, `VITE_API_GATEWAY_URL=https://<gateway domain>` |

The queue name defaults to `daily_reminder_queue` in all processes. If customizing it, set the same value as `NOTIFICATION_QUEUE_NAME` on the gateway and `QUEUE_NAME` on the worker and scheduler. The scheduler is a persistent BullMQ process that registers the recurring job. Deploy one scheduler replica and keep it connected.

Configure `GEMINI_API_KEY` and a fallback such as `GROQ_API_KEY` or `OPENROUTER_API_KEY` to survive a single provider outage. Check the selected model IDs and quotas on your own accounts. Grok is optional via `XAI_API_KEY` and an `xai` entry in `AI_PROVIDER_ORDER`. Provider credentials go only on the orchestrator. The public client only needs the gateway URL and must be rebuilt after changing that URL.

For live email, set `RESEND_API_KEY` and `EMAIL_FROM` on the worker using a verified Resend sender. [Resend send email documentation](https://resend.com/docs/api-reference/emails/send-email) SMTP is also supported on a Railway plan that permits outbound SMTP. Configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` and an authorized `EMAIL_FROM` address. HTTPS delivery takes precedence when the Resend key is configured. With neither delivery provider, email jobs are simulated. [Railway outbound networking](https://docs.railway.com/networking/outbound-networking)

## 3. Verify before sharing the URL

1. Check the core logs for successful Prisma migrations. The seed command clears application data and is for disposable local or staging databases.
2. Request `https://<gateway domain>/health` and confirm HTTP 200 with core, AI, and Redis healthy. Check the AI and worker logs for initialization and verify the scheduler logged registration of the next job.
3. Sign up with an email you control, verify a zero streak, generate a fresh roadmap, repeat the same request to confirm a cache hit, and reopen it from My Path. Complete today's task, refresh, and check progress. Try schedule adaptation and generate notes when a milestone is eligible.
4. On staging, trigger an uncached generation with the first provider unavailable and a real fallback configured. Check `providerTrace` for the provider that served each agent, then restore the normal provider order.
5. Use a near-term staging schedule and a fresh account with a due unfinished task to verify one worker job, a database audit record, and actual delivery to your inbox. Restore the daily schedule afterward.
6. Enable an uptime check for the public gateway and alerts for provider failures, worker failures, Redis memory, and database backups. For a code rollback, redeploy the prior healthy revision. Check schema compatibility before rolling back code after a migration.

If using Vercel for the frontend instead, import the same repository with root `client`, set `VITE_API_GATEWAY_URL`, and set Railway gateway `CORS_ORIGIN` to the Vercel production origin. The frontend build publishes `dist`.
