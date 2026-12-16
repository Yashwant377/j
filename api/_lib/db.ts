import { neon } from "@neondatabase/serverless";
import { HttpError } from "./http.js";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type Row = Record<string, any>;

let client: ReturnType<typeof neon> | null = null;
let ready: Promise<void> | null = null;

function sql() {
  if (!client) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new HttpError(500, "Database is not configured. Set DATABASE_URL (Neon connection string).");
    client = neon(url);
  }
  return client;
}

/** Idempotent schema bootstrap — runs once per cold start. Mirrors db/schema.sql. */
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS admin_users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    email text NOT NULL UNIQUE,
    password_hash text NOT NULL,
    role text NOT NULL DEFAULT 'owner' CHECK (role IN ('owner','editor')),
    created_at timestamptz NOT NULL DEFAULT now(),
    last_login_at timestamptz
  )`,
  `CREATE TABLE IF NOT EXISTS admin_sessions (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    token_hash text NOT NULL UNIQUE,
    ip text, user_agent text,
    created_at timestamptz NOT NULL DEFAULT now(),
    last_seen_at timestamptz NOT NULL DEFAULT now(),
    expires_at timestamptz NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_user ON admin_sessions(user_id)`,
  `CREATE TABLE IF NOT EXISTS password_resets (
    token_hash text PRIMARY KEY,
    user_id uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL,
    used boolean NOT NULL DEFAULT false,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE TABLE IF NOT EXISTS login_history (
    id bigserial PRIMARY KEY,
    email text, success boolean NOT NULL, reason text,
    ip text, user_agent text,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_login_ip_time ON login_history(ip, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS content (
    key text PRIMARY KEY,
    data jsonb NOT NULL,
    updated_at timestamptz NOT NULL DEFAULT now(),
    updated_by text
  )`,
  `CREATE TABLE IF NOT EXISTS content_revisions (
    id bigserial PRIMARY KEY,
    key text NOT NULL,
    data jsonb NOT NULL,
    created_by text,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_revisions_key ON content_revisions(key, id DESC)`,
  `CREATE TABLE IF NOT EXISTS messages (
    id bigserial PRIMARY KEY,
    name text NOT NULL, email text NOT NULL, subject text NOT NULL, message text NOT NULL,
    status text NOT NULL DEFAULT 'unread' CHECK (status IN ('unread','read','archived')),
    ip_hash text,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_messages_status ON messages(status, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_messages_ip ON messages(ip_hash, created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS audit_logs (
    id bigserial PRIMARY KEY,
    user_email text, action text NOT NULL, detail text, ip text,
    created_at timestamptz NOT NULL DEFAULT now()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_audit_time ON audit_logs(created_at DESC)`,
];

async function ensureSchema() {
  if (!ready) {
    ready = (async () => {
      const s = sql();
      for (const stmt of SCHEMA) await s.query(stmt);
    })().catch((e) => {
      ready = null;
      throw e;
    });
  }
  return ready;
}

export async function query<T = Row>(text: string, params: unknown[] = []): Promise<T[]> {
  await ensureSchema();
  try {
    return (await sql().query(text, params)) as unknown as T[];
  } catch (e) {
    console.error("DB error:", e);
    throw new HttpError(500, "Database error");
  }
}
