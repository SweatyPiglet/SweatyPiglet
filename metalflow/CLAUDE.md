# MetalFlow — Project Instructions

## Overview

MetalFlow is an AI-native commodities marketplace. Phase 1 wedge: free inventory management SaaS for warehouse operators (sand & gravel). The platform aggregates supply-demand data and enables direct buyer-seller matching with integrated logistics.

## Tech Stack

- **Monorepo**: pnpm workspaces
- **Backend**: Hono 4.x + Node.js 22 + TypeScript
- **Database**: PostgreSQL 16 via Drizzle ORM (postgres.js driver)
- **Queue**: BullMQ + Redis 7 (via ioredis)
- **Frontend**: Next.js 15 (App Router) + Tailwind CSS 4 + shadcn/ui + Zustand
- **AI**: Anthropic Claude API for agent reasoning

## Conventions

- All code in TypeScript, strict mode
- Database schema in `backend/src/db/schema/`
- API routes in `backend/src/routes/`
- Agent stubs in `backend/src/agents/`
- Use zod for all input validation
- File naming: kebab-case
- Component naming: PascalCase
- Function naming: camelCase
- Prefer explicit imports over barrel re-exports in application code

## Project Structure

```
metalflow/
├── agents/          # Agent personality definitions (markdown)
├── backend/src/
│   ├── agents/      # Agent runtime code
│   ├── db/          # Database connection, schema, seed
│   ├── lib/         # Shared utilities (env validation)
│   ├── middleware/   # Hono middleware
│   └── routes/      # API route handlers
├── frontend/src/
│   ├── app/         # Next.js App Router pages
│   ├── components/  # React components (ui/, layout/)
│   ├── lib/         # Client utilities (api client, cn helper)
│   └── store/       # Zustand stores
└── docker-compose.yml
```

## Agent Team

8 specialized agents, each defined in `/agents/*.md`:
- **ORCH** — Orchestrator, coordinates all agents
- **INGEST** — Data ingestion and normalization
- **RECON** — Inventory reconciliation
- **MATCH** — Supply-demand matching
- **LOGISTICS** — Freight and shipment coordination
- **INTEL** — Market intelligence and reporting
- **COMPLY** — Regulatory compliance monitoring
- **SUCCESS** — Customer onboarding and support

## Running Locally

```bash
docker compose up -d        # Start PostgreSQL + Redis
pnpm install                # Install all dependencies
pnpm db:push                # Apply schema to database
pnpm db:seed                # Insert demo data
pnpm dev                    # Start backend (4000) + frontend (3000)
```

## Testing

- Backend: `pnpm --filter backend tsc --noEmit` (typecheck)
- Frontend: `pnpm --filter frontend build` (build check)
- API: `curl http://localhost:4000/api/health`

## Key Decisions

- Use `postgres` package (postgres.js), NOT `pg` (node-postgres)
- Drizzle import path: `drizzle-orm/postgres-js`
- Auth is a stub in Phase 0 (`Bearer metalflow-dev-token`)
- All agent actions require human approval in Phase 1
