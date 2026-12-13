
# Incident Report

## Symptom

Health check returned 503 after deploying sha-abc1234. Observed via `curl http://<VM_IP>/health` returning `{"status":"unhealthy"}` and the GitHub Actions deploy job turning red.

## Investigation Trail

1. Checked `docker compose -f docker-compose.prod.yml ps` → all containers Up.
2. Checked `docker compose logs backend` → database connection refused.
3. Checked `docker compose logs db` → database started but not ready.
4. Ruled in: race condition between backend start and db readiness.

## Root Cause

`deploy.sh` started the backend before PostgreSQL was ready to accept connections. The health check correctly caught this and triggered rollback.

## Fix

Added `healthcheck` to the `db` service in compose and `depends_on: db: condition: service_healthy`. Before/after: workflow now waits for db readiness.

## Design Reflection

My Phase 0 design defined `/health` as "must touch the database" — this made the failure catchable. If I had only checked HTTP 200, the broken backend would have gone live. I would add an explicit `db` healthcheck to the compose file from the start, not just rely on `depends_on`.
