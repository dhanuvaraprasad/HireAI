# HireAI

HireAI is a full-stack job portal and applicant tracking system built as a TypeScript monorepo. It includes candidate, recruiter, and administrator workflows, secure resume handling, background resume analysis, explainable job matching, interview scheduling, and analytics based on stored records.

## Features

- Candidate/recruiter registration, login, refresh-token rotation, logout, role-based access, email verification, password reset, profile editing, account export, and candidate account deletion.
- Public job search with filters, pagination, job detail, saved jobs, recruiter job creation/editing/publish/pause/close/duplicate workflows.
- Applications with duplicate prevention, candidate history and withdrawal, recruiter pipeline stages, private recruiter notes, candidate comparison, and notifications.
- Private PDF resume upload, queue-backed parsing, analysis status, skill extraction, match scores, skill gaps, secure download, replacement, and delete.
- Interview scheduling, rescheduling, cancellation, notifications, and recruiter analytics.
- Admin user/job moderation views and audit log.
- Optional OpenAI-compatible assistance for resume extraction, match explanations, interview questions, job descriptions, and skill-gap recommendations. Deterministic matching remains available without an AI provider.
- Docker Compose services for MongoDB, Redis, API, worker, and web frontend.

## Architecture

```mermaid
flowchart LR
  Browser[React + Vite] -->|REST /api/v1| API[Express API]
  API --> DB[(MongoDB)]
  API --> Redis[(Redis + BullMQ)]
  Redis --> Worker[Resume worker]
  Worker --> DB
  Worker --> AI[Optional AI provider]
  API --> Storage[Private local or S3-compatible storage]
```

The API validates input and enforces authentication, authorization, and workflow rules. MongoDB stores durable records. Redis/BullMQ handles resume processing. Resume files are stored outside the public web root or in a private S3-compatible bucket; downloads use short-lived signed URLs when S3 is configured.

## Repository layout

```text
apps/api/       Express API, Mongo models, routes, services, worker, tests
apps/web/       React, TypeScript, Vite candidate/recruiter/admin experiences
packages/shared Shared TypeScript types and schemas
 deploy/        Web server configuration
Dockerfile      API, worker, and web container targets
docker-compose.yml
```

## Run locally

Prerequisites: Node.js 20+, npm, and Docker Desktop with Compose.

1. Configure local environment:

   ```powershell
   Copy-Item .env.example .env
   ```

   Set `JWT_SECRET` to a unique random value of at least 32 characters. Set `DEMO_PASSWORD` to a password of at least 10 characters if you want demo data.

2. Start the complete stack:

   ```powershell
   docker compose up -d --build
   ```

   Web: <http://localhost:5173>  
   API health: <http://localhost:4000/api/v1/health>  
   OpenAPI document: <http://localhost:4000/api/v1/openapi.json>

3. Optionally seed fictional demo records:

   ```powershell
   npm.cmd install
   npm.cmd run seed --prefix apps/api
   ```

   Seed is non-destructive and requires `DEMO_PASSWORD`. It creates fictional candidate/recruiter accounts and jobs. A bootstrap administrator is only created when both `BOOTSTRAP_ADMIN_EMAIL` and `BOOTSTRAP_ADMIN_PASSWORD` are explicitly set.

For a non-container development loop, run `npm.cmd install`, start MongoDB and Redis, then use `npm.cmd run dev`. The resume worker runs separately with `npm.cmd run worker --prefix apps/api`.

## Configuration

See `.env.example` for all settings. Important optional integrations:

| Setting | Purpose |
|---|---|
| `MONGODB_URI`, `REDIS_URL` | MongoDB and BullMQ/Redis connections |
| `JWT_SECRET` | Access and refresh token signing secret; replace the example value |
| `AI_PROVIDER`, `AI_API_KEY`, `AI_BASE_URL`, `AI_MODEL` | Optional OpenAI-compatible structured-output provider |
| `S3_BUCKET`, `S3_REGION`, `S3_ENDPOINT`, credentials | Optional private S3-compatible resume storage |
| `EMAIL_HOST`, `EMAIL_USER`, `EMAIL_PASSWORD`, `EMAIL_FROM` | Optional SMTP for verification and password reset |
| `MAX_RESUME_BYTES`, `UPLOAD_DIR` | PDF upload limit and local private file location |

Without SMTP in development, verification/reset flows return a one-time token for local use. Production requires email configuration and verified email before login. Do not use development token responses or local uploads for a public production deployment.

## Development commands

```powershell
npm.cmd run dev
npm.cmd run typecheck
npm.cmd run build
npm.cmd test
```

`npm.cmd run dev` starts the API and Vite web app. `npm.cmd test` runs API unit and HTTP smoke tests. Build outputs are generated under each workspace's ignored `dist` directory.

## Data model

Core models include User, Job, Resume, Application, SavedJob, Interview, Notification, RecruiterNote, RefreshSession, AuditLog, and EmailToken. Unique indexes prevent duplicate applications and saved-job records. Refresh tokens and one-time email tokens are stored as hashes; private notes and resume access are role/ownership checked. Application stage changes follow an explicit transition map.

## Verification and limits

The repository includes unit tests for deterministic match scoring and workflow transitions, plus API health/OpenAPI/validation smoke tests. A production build and those tests were verified during assembly. Docker and a live MongoDB/Redis integration environment were unavailable here, so container startup, database migrations/index initialization, SMTP delivery, S3 access, and external AI-provider calls still need deployment-environment verification. The AI integration is optional and does not fabricate candidate information; without a configured provider, resume parsing uses deterministic extraction from available PDF text.
