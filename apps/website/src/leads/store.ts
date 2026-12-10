import { join } from "node:path";
import { Pool } from "pg";
import type { LeadReceipt } from "./contract";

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
    mock_crm_id text NOT NULL UNIQUE
  );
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

type SavedLead = { request_id: string; received_at: Date; payload_hash: string };

export function leadReceipt(row: SavedLead, duplicate: boolean): LeadReceipt {
  return { requestId: row.request_id, receivedAt: row.received_at.toISOString(), status: "saved", crm: "mocked", duplicate };
}

export async function existingLead(key: string) {
  const db = await database();
  const [row] = await db.rows<SavedLead>(
    "SELECT request_id, received_at, payload_hash FROM intake_leads WHERE idempotency_key = $1",
    [key],
  );
  return row;
}

export async function saveLead(key: string, requestId: string, hash: string, payload: unknown, mockId: string) {
  const db = await database();
  const [inserted] = await db.rows<SavedLead>(
    `INSERT INTO intake_leads (idempotency_key, request_id, payload_hash, payload, mock_crm_id)
     VALUES ($1, $2, $3, $4, $5)
     ON CONFLICT (idempotency_key) DO NOTHING
     RETURNING request_id, received_at, payload_hash`,
    [key, requestId, hash, JSON.stringify(payload), mockId],
  );
  if (inserted) return { row: inserted, duplicate: false };

  // A separate statement observes the competing transaction after the unique constraint has resolved.
  const existing = await existingLead(key);
  if (!existing) throw new Error("Missing idempotent record");
  return { row: existing, duplicate: true };
}
