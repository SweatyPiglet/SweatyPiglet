# MetalFlow Roadmap

## Phase 0: Scaffold (Current)
- [x] Monorepo setup (pnpm workspaces)
- [x] Docker Compose (PostgreSQL + Redis)
- [x] Database schema (Drizzle ORM)
- [x] Seed data (sand & gravel, New Johnsonville TN)
- [x] Backend API (Hono, inventory CRUD)
- [x] Agent stubs (8 agents with BullMQ queue)
- [x] Frontend shell (Next.js 15, dashboard, inventory table)
- [x] CI pipeline (GitHub Actions)

## Phase 1: Inventory SaaS — The Wedge (Weeks 2-6)
- [ ] INGEST agent: CSV upload + email parsing
- [ ] RECON agent: cross-reference counterparty inventory
- [ ] Full inventory dashboard with upload interface
- [ ] Discrepancy alerts UI
- [ ] Customer onboarding flow
- [ ] Real authentication (Supabase Auth or similar)
- [ ] Production deployment (Vercel + managed PostgreSQL)

## Phase 2: Data Intelligence (Weeks 7-12)
- [ ] INTEL agent: anonymized data aggregation
- [ ] Market insight reports (weekly supply-demand)
- [ ] Analytics dashboard for traders
- [ ] Stripe billing (SaaS + data subscriptions)
- [ ] MATCH agent: basic supply-demand suggestions
- [ ] Expand to 3+ warehouse operators

## Phase 3: Logistics Integration (Weeks 13-20)
- [ ] LOGISTICS agent: Uber Freight API integration
- [ ] Shipment scheduling and tracking UI
- [ ] Route optimization engine
- [ ] COMPLY agent: transaction monitoring + audit trail
- [ ] Real-time WebSocket updates

## Phase 4: Network Effects (Weeks 21+)
- [ ] Full buyer-seller marketplace
- [ ] Reputation/trust system
- [ ] SUCCESS agent: automated customer success
- [ ] Always-on agents (Slack/email support)
- [ ] Expand to metals (steel, aluminum)
- [ ] Geographic expansion
