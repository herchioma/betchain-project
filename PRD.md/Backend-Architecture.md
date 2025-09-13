# Backend Architecture (Off-Chain Layer)

## Goal
Provide persistence, indexing and enriched analytics for the BetChain IDO beyond what the smart contracts expose directly.

## Responsibilities
- Index on-chain events (Purchase/Claim) and persist immutable records.
- Normalize token & ETH amounts (store raw integers + human fmt).
- Serve low-latency aggregated endpoints (status, leaderboard, achievements, user history).
- Enforce optional business rules not on-chain (per-wallet caps, KYC flags, rate limiting).
- Provide export & analytics surfaces (CSV, dashboards).

## High-Level Components
1. API (Next.js route handlers) – stateless, reads cache/DB.
2. Indexer Worker – listens to chain via WebSocket RPC provider; decodes events; idempotently upserts.
3. Database – PostgreSQL (recommended) or SQLite dev.
4. Cache – Redis for hot aggregates (tokensSold, participantCount).
5. Task Queue – Optional (BullMQ) for heavy recomputations (leaderboard snapshots).
6. Observability – Structured logs + metrics (pino, OpenTelemetry).

## Current Scaffold (This Commit)
- Added route handlers: `/api/sale/status`, `/api/purchases`, `/api/leaderboard`, `/api/achievements`, `/api/config`.
- In-memory store placeholder (`lib/memory-store.ts`). Replace with DB layer.
- Validation via `zod` for purchase POST.

## Suggested DB Schema (PostgreSQL)
```sql
CREATE TABLE wallets (
  address        BYTEA PRIMARY KEY,
  first_seen_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  kyc_status     TEXT DEFAULT 'unverified'
);

CREATE TABLE purchases (
  id             UUID PRIMARY KEY,
  tx_hash        BYTEA UNIQUE,
  wallet_address BYTEA NOT NULL REFERENCES wallets(address),
  eth_amount_wei NUMERIC(78,0) NOT NULL,
  token_amount   NUMERIC(78,0) NOT NULL,
  status         TEXT NOT NULL CHECK (status IN ('pending','onchain','failed')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  confirmed_at   TIMESTAMPTZ
);

CREATE TABLE claims (
  id UUID PRIMARY KEY,
  tx_hash BYTEA UNIQUE,
  wallet_address BYTEA NOT NULL REFERENCES wallets(address),
  amount NUMERIC(78,0) NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE price_history (
  id BIGSERIAL PRIMARY KEY,
  price_wei NUMERIC(78,0) NOT NULL,
  set_tx_hash BYTEA,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_purchases_wallet ON purchases(wallet_address);
CREATE INDEX idx_claims_wallet ON claims(wallet_address);
```

## Event Indexing Flow
1. Subscribe to `Purchased(address,uint256,uint256)` and `Claimed(address,uint256)`.
2. On event: start DB tx; upsert wallet; insert purchase/claim if tx hash absent; commit.
3. Update aggregates atomically (increment tokensSold, ethRaised, participantCount) – or recompute periodically.

## Aggregation Strategy
Real-time endpoints should avoid full table scans:
- Maintain materialized row in `sale_aggregate` (single row) updated by triggers or worker.
- Leaderboard: maintain rolling top N table; full recompute every X mins.

## API Endpoints (Target Contract-Aligned)
| Method | Path | Purpose | Notes |
|--------|------|---------|-------|
| GET | /api/sale/status | Aggregated sale metrics | Cached 5s |
| GET | /api/purchases?wallet=0x | User purchase history | Pagination later |
| POST | /api/purchases | Pre-commit intent (optional) | Returns record id for tracking |
| GET | /api/leaderboard | Top contributors | Limit param |
| GET | /api/achievements | Static/dynamic achievements | Badge system |
| GET | /api/config | Public chain + contract metadata | For frontend config |
| GET | /api/users/:address/summary | (Future) aggregated user stats | Combines purchases + claims |

## Data Integrity
- Enforce unique constraint on tx_hash to prevent double ingestion.
- All amounts stored as integer base units (wei / smallest token unit).
- Derive floating & USD values at read time or cached ephemeral.

## Security & Abuse Mitigation
- Rate limit POST endpoints by IP + wallet (Redis token bucket).
- Validate signatures for purchase intents (EIP-191) if used.
- CORS locked to frontend origin.
- Input validation (zod) – already scaffolded.

## Next Implementation Steps
1. Integrate ethers/viem + contract ABI in a dedicated indexer module (server process or separate worker).
2. Replace memory store with Prisma + Postgres.
3. Add caching layer for `/api/sale/status` (revalidate every 3–5s).
4. Wire frontend panels to fetch new endpoints instead of mock contexts.
5. Add SWR / React Query for stale-while-revalidate UI.
6. Implement signature-based authenticated POST (optional).
7. Add tests (Vitest) for route handlers & validation.

## Frontend Migration Notes
- Replace `RealTimeProvider` with SWR fetching `/api/sale/status` + WebSocket subscription for push updates.
- Replace simulated purchase with actual `buy()` contract call; upon tx hash, POST intent for tracking.
- Poll or listen for confirmation (indexer marks status=onchain).

## Observability
- Structure logs: `{layer:'api', path:'/api/purchases', wallet, status, ms}`.
- Add health endpoint /api/health (future).

---
Draft complete.
