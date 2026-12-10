import { join } from "node:path";
import { Pool } from "pg";
import type { Lead, LeadReceipt } from "./contract";
import type { DeliveryPayload, DeliveryResult } from "@integration/espocrm";
import { maxAttempts, retryDelay } from "./delivery-policy.ts";

type Row = Record<string, unknown>;
type Database = {
  rows: <T extends Row>(sql: string, parameters?: unknown[]) => Promise<T[]>;
  close: () => Promise<void>;
};

const migration = `
DO \$\$
BEGIN
  PERFORM pg_advisory_xact_lock(64034001);
  CREATE TABLE IF NOT EXISTS intake_leads (
    idempotency_key uuid PRIMARY KEY,
    request_id uuid NOT NULL UNIQUE,
    payload_hash text NOT NULL,
    received_at timestamptz NOT NULL DEFAULT now(),
    payload jsonb NOT NULL,
    mock_crm_id text UNIQUE
  );
  IF EXISTS (SELECT FROM information_schema.columns WHERE table_schema = current_schema()
    AND table_name = 'intake_leads' AND column_name = 'mock_crm_id' AND is_nullable = 'NO') THEN
    ALTER TABLE intake_leads ALTER COLUMN mock_crm_id DROP NOT NULL;
  END IF;
  CREATE TABLE IF NOT EXISTS intake_delivery (
    request_id uuid PRIMARY KEY REFERENCES intake_leads(request_id) ON DELETE CASCADE,
    mode text NOT NULL CHECK (mode IN ('mock', 'espo')),
    state text NOT NULL DEFAULT 'pending' CHECK (state IN ('pending', 'processing', 'delivered', 'dead')),
    attempts integer NOT NULL DEFAULT 0,
    next_attempt_at timestamptz NOT NULL DEFAULT now(),
    lease_until timestamptz,
    lease_token uuid,
    crm_id text,
    last_error text,
    delivered_at timestamptz
  );
  CREATE INDEX IF NOT EXISTS intake_delivery_pending ON intake_delivery (mode, next_attempt_at) WHERE state = 'pending';
  CREATE INDEX IF NOT EXISTS intake_delivery_processing ON intake_delivery (mode, lease_until) WHERE state = 'processing';
  CREATE TABLE IF NOT EXISTS intake_rate_limits (
    caller text NOT NULL,
    window_number bigint NOT NULL,
    attempts integer NOT NULL,
    PRIMARY KEY (caller, window_number)
  );
END
\$\$;`;

const scope = globalThis as typeof globalThis & { kazLeadDatabase?: Promise<Database> };

async function connect() {
  const connectionString = process.env.LEADS_DATABASE_URL;
  let db: Database;
  if (process.env.NODE_ENV === "development" && !process.env.VERCEL_ENV && !connectionString) {
    const { PGlite } = await import("@electric-sql/pglite");
    const postgres = await PGlite.create(process.env.LEADS_DEV_DB_PATH || join(process.cwd(), ".leads-dev"));
    db = {
      rows: async <T extends Row>(sql: string, params?: unknown[]) => (await postgres.query<T>(sql, params)).rows,
      close: () => postgres.close(),
    };
  } else {
    if (!connectionString) throw new Error("Missing lead database configuration");
    const pool = new Pool({ connectionString, max: 3, idleTimeoutMillis: 10_000, connectionTimeoutMillis: 5_000, statement_timeout: 5_000 });
    pool.on("error", () => console.error("lead_db_idle_error"));
    db = {
      rows: async <T extends Row>(sql: string, params?: unknown[]) => (await pool.query<T>(sql, params)).rows,
      close: () => pool.end(),
    };
  }
  try {
    await db.rows(migration);
  } catch (error) {
    await db.close();
    throw error;
  }
  return db;
}

function database() {
  scope.kazLeadDatabase ??= connect().catch((error) => {
    delete scope.kazLeadDatabase;
    throw error;
  });
  return scope.kazLeadDatabase;
}

export async function takeRateLimit(caller: string) {
  const db = await database();
  const windowNumber = Math.floor(Date.now() / 600_000);
  const [row] = await db.rows<{ attempts: number }>(
    `WITH expired AS (DELETE FROM intake_rate_limits WHERE window_number < $2::bigint - 1)
     INSERT INTO intake_rate_limits (caller, window_number, attempts) VALUES ($1, $2, 1)
     ON CONFLICT (caller, window_number) DO UPDATE
     SET attempts = intake_rate_limits.attempts + 1
     WHERE intake_rate_limits.attempts < 8
     RETURNING attempts`,
    [caller, windowNumber],
  );
  return Boolean(row);
}

export type DeliveryMode = "mock" | "espo";
type DeliveryState = "pending" | "processing" | "delivered" | "dead";
type SavedLead = { request_id: string; received_at: Date; payload_hash: string; mode: DeliveryMode; state: DeliveryState };

export async function demoLead(id: string) {
  const db = await database();
  const [row] = await db.rows<{
    request_id: string; received_at: Date; payload: Lead & { estimate?: { version: string; totalTiyn: string; currency: "KZT" } | null }; state: DeliveryState;
    crm_id: string | null; delivered_at: Date | null;
  }>(
    `SELECT l.request_id, l.received_at, l.payload, COALESCE(d.state, 'delivered') AS state,
       COALESCE(d.crm_id, l.mock_crm_id) AS crm_id, d.delivered_at
     FROM intake_leads l LEFT JOIN intake_delivery d ON d.request_id = l.request_id
     WHERE l.request_id = $1 AND (d.mode = 'mock' OR (d.mode IS NULL AND l.mock_crm_id IS NOT NULL))`,
    [id],
  );
  return row;
}

export function leadReceipt(row: SavedLead, duplicate: boolean): LeadReceipt {
  const crm = row.state === "dead" ? "delivery_failed" :
    row.mode === "mock" ? (row.state === "delivered" ? "mocked" : "mock_queued") :
    row.state === "delivered" ? "delivered" : "queued";
  return { requestId: row.request_id, receivedAt: row.received_at.toISOString(), status: "saved", crm, duplicate };
}

export async function existingLead(key: string) {
  const db = await database();
  const [row] = await db.rows<SavedLead>(
    `SELECT l.request_id, l.received_at, l.payload_hash, COALESCE(d.mode, 'mock') AS mode,
       COALESCE(d.state, 'delivered') AS state
     FROM intake_leads l LEFT JOIN intake_delivery d ON d.request_id = l.request_id
     WHERE l.idempotency_key = $1`,
    [key],
  );
  return row;
}

export async function saveLead(key: string, requestId: string, hash: string, payload: unknown, mode: DeliveryMode) {
  const db = await database();
  const [inserted] = await db.rows<SavedLead>(
    `WITH inserted AS (
       INSERT INTO intake_leads (idempotency_key, request_id, payload_hash, payload)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (idempotency_key) DO NOTHING
       RETURNING request_id, received_at, payload_hash
     ), queued AS (
       INSERT INTO intake_delivery (request_id, mode)
       SELECT request_id, $5 FROM inserted
       RETURNING request_id, mode, state
     )
     SELECT i.*, q.mode, q.state FROM inserted i JOIN queued q USING (request_id)`,
    [key, requestId, hash, JSON.stringify(payload), mode],
  );
  if (inserted) return { row: inserted, duplicate: false };

  // A separate statement observes the competing transaction after the unique constraint has resolved.
  const existing = await existingLead(key);
  if (!existing) throw new Error("Missing idempotent record");
  return { row: existing, duplicate: true };
}

export type DeliveryJob = {
  request_id: string;
  received_at: Date;
  lease_token: string;
  attempts: number;
  payload: Omit<DeliveryPayload, "requestId" | "receivedAt">;
};

export async function claimDelivery(mode: DeliveryMode, leaseToken: string, id?: string) {
  const db = await database();
  return db.rows<DeliveryJob>(
    `WITH expired AS (
       UPDATE intake_delivery SET state = 'dead', last_error = 'lease_exhausted', lease_token = NULL, lease_until = NULL
       WHERE mode = $1 AND state = 'processing' AND lease_until <= now() AND attempts >= $3
     ), due AS (
       SELECT request_id FROM intake_delivery
       WHERE mode = $1 AND attempts < $3 AND ($4::uuid IS NULL OR request_id = $4)
         AND ((state = 'pending' AND next_attempt_at <= now()) OR (state = 'processing' AND lease_until <= now()))
       ORDER BY next_attempt_at, request_id LIMIT 3 FOR UPDATE SKIP LOCKED
     ), claimed AS (
       UPDATE intake_delivery d
       SET state = 'processing', attempts = attempts + 1, lease_token = $2, lease_until = now() + interval '2 minutes'
       FROM due WHERE d.request_id = due.request_id
       RETURNING d.request_id, d.attempts, d.lease_token
     )
     SELECT c.*, l.received_at, l.payload FROM claimed c JOIN intake_leads l USING (request_id)`,
    [mode, leaseToken, maxAttempts, id ?? null],
  );
}

export async function finishDelivery(job: DeliveryJob, result: DeliveryResult) {
  const db = await database();
  const state = result.ok ? "delivered" : result.retry && job.attempts < maxAttempts ? "pending" : "dead";
  const delay = result.ok ? 0 : retryDelay(job.attempts, result.retryAfterSeconds);
  const [updated] = await db.rows<{ state: typeof state }>(
    `UPDATE intake_delivery SET state = $3, lease_token = NULL, lease_until = NULL, crm_id = $4,
       delivered_at = CASE WHEN $3 = 'delivered' THEN now() ELSE NULL END,
       last_error = $5, next_attempt_at = now() + ($6::integer * interval '1 second')
     WHERE request_id = $1 AND lease_token = $2 AND state = 'processing'
     RETURNING state`,
    [job.request_id, job.lease_token, state, result.ok ? result.crmId : null, result.ok ? null : result.code, delay],
  );
  return updated?.state;
}

export async function deliveryBacklog(mode: DeliveryMode) {
  const db = await database();
  const [row] = await db.rows<{ dead: number; overdue: number }>(
    `SELECT count(*) FILTER (WHERE state = 'dead')::integer AS dead,
       count(*) FILTER (WHERE (state = 'pending' AND next_attempt_at < now() - interval '5 minutes')
         OR (state = 'processing' AND lease_until < now()))::integer AS overdue
     FROM intake_delivery WHERE mode = $1 AND state <> 'delivered'`,
    [mode],
  );
  return row;
}
