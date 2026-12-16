import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { query } from "./db.js";
import { HttpError, clientIp } from "./http.js";

export const COOKIE = "ym_session";
const SESSION_MAX_MS = 7 * 24 * 60 * 60 * 1000; // absolute lifetime
const SESSION_IDLE_MS = 12 * 60 * 60 * 1000; // idle timeout

export const sha256 = (s: string) => crypto.createHash("sha256").update(s).digest("hex");
export const randomToken = () => crypto.randomBytes(32).toString("hex");
export const hashPassword = (p: string) => bcrypt.hash(p, 12);
// A real bcrypt hash used to keep login timing constant for unknown accounts.
let dummy: Promise<string> | null = null;
export const dummyHash = () => (dummy ??= bcrypt.hash(randomToken(), 12));

export function passwordProblem(p: string): string | null {
  if (typeof p !== "string" || p.length < 12) return "Password must be at least 12 characters.";
  if (p.length > 128) return "Password is too long.";
  if (!/[a-z]/i.test(p) || !/\d/.test(p)) return "Use letters and at least one number.";
  return null;
}

export interface Session {
  sessionId: string;
  userId: string;
  email: string;
  role: string;
}

function cookies(req: VercelRequest): Record<string, string> {
  const out: Record<string, string> = {};
  (req.headers.cookie ?? "").split(";").forEach((p) => {
    const i = p.indexOf("=");
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  });
  return out;
}

export function setSessionCookie(res: VercelResponse, token: string, maxAgeSec = SESSION_MAX_MS / 1000) {
  res.setHeader(
    "Set-Cookie",
    `${COOKIE}=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${Math.floor(maxAgeSec)}`,
  );
}
export const clearSessionCookie = (res: VercelResponse) => setSessionCookie(res, "", 0);

export async function createSession(req: VercelRequest, res: VercelResponse, userId: string) {
  const token = randomToken();
  await query(
    `INSERT INTO admin_sessions (user_id, token_hash, ip, user_agent, expires_at)
     VALUES ($1,$2,$3,$4, now() + interval '7 days')`,
    [userId, sha256(token), clientIp(req), String(req.headers["user-agent"] ?? "").slice(0, 300)],
  );
  setSessionCookie(res, token);
  // housekeeping
  await query(`DELETE FROM admin_sessions WHERE expires_at < now()`);
}

export async function getSession(req: VercelRequest): Promise<Session | null> {
  const token = cookies(req)[COOKIE];
  if (!token || token.length < 32) return null;
  const rows = await query<{ id: string; user_id: string; email: string; role: string; last_seen_at: string }>(
    `SELECT s.id, s.user_id, u.email, u.role, s.last_seen_at
       FROM admin_sessions s JOIN admin_users u ON u.id = s.user_id
      WHERE s.token_hash = $1 AND s.expires_at > now()`,
    [sha256(token)],
  );
  const r = rows[0];
  if (!r) return null;
  if (Date.now() - new Date(r.last_seen_at).getTime() > SESSION_IDLE_MS) {
    await query(`DELETE FROM admin_sessions WHERE id = $1`, [r.id]);
    return null;
  }
  await query(`UPDATE admin_sessions SET last_seen_at = now() WHERE id = $1`, [r.id]);
  return { sessionId: r.id, userId: r.user_id, email: r.email, role: r.role };
}

/** Every admin API call independently verifies the session, CSRF header and origin. */
export async function requireAdmin(req: VercelRequest): Promise<Session> {
  if (req.method && !["GET", "HEAD"].includes(req.method)) {
    if (req.headers["x-requested-with"] !== "portfolio") throw new HttpError(403, "Missing CSRF header");
    const origin = req.headers.origin;
    if (origin) {
      let host = "";
      try {
        host = new URL(origin).host;
      } catch {
        /* invalid */
      }
      if (host !== req.headers.host) throw new HttpError(403, "Cross-origin request blocked");
    }
  }
  const s = await getSession(req);
  if (!s) throw new HttpError(401, "Not authenticated");
  return s;
}

export async function audit(email: string | null, action: string, detail: string, req: VercelRequest) {
  await query(`INSERT INTO audit_logs (user_email, action, detail, ip) VALUES ($1,$2,$3,$4)`, [
    email,
    action,
    detail.slice(0, 500),
    clientIp(req),
  ]);
}

/** Create the first administrator from ADMIN_EMAIL / ADMIN_PASSWORD env vars (only when no admin exists). */
export async function ensureBootstrapAdmin() {
  const count = await query<{ n: string }>(`SELECT count(*)::text AS n FROM admin_users`);
  if (Number(count[0]?.n) > 0) return;
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) return;
  if (passwordProblem(password)) {
    console.error("ADMIN_PASSWORD does not meet the password policy (12+ chars, letters and numbers).");
    return;
  }
  await query(`INSERT INTO admin_users (email, password_hash, role) VALUES ($1,$2,'owner') ON CONFLICT DO NOTHING`, [
    email,
    await hashPassword(password),
  ]);
}

export { bcrypt };
