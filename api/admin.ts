import crypto from "node:crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { query } from "./_lib/db.js";
import {
  audit, bcrypt, clearSessionCookie, createSession, dummyHash, ensureBootstrapAdmin, hashPassword,
  passwordProblem, randomToken, requireAdmin, sha256,
} from "./_lib/auth.js";
import { HttpError, body, clientIp, escapeHtml, send, str, wrap } from "./_lib/http.js";
import { emailEnabled, sendEmail } from "./_lib/email.js";

const ARRAY_KEYS = ["heroButtons", "aboutCards", "skillCategories", "skills", "certifications", "projects", "experiences", "services", "events", "socials", "sections", "navItems", "media"];
const OBJECT_KEYS = ["profile", "hero", "about", "footer", "appearance", "resume", "seo"];
const STATUSES = ["draft", "published", "archived"];
const HEX = /^#[0-9a-f]{6}$/i;
const ALLOWED_FORMATS = "jpg,jpeg,png,webp,gif,avif,pdf";
const IMAGE_MIME = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

/* ---------- content validation / sanitising ---------- */
function clean(v: unknown, depth = 0): unknown {
  if (depth > 8) throw new HttpError(400, "Content is nested too deeply");
  if (typeof v === "string") {
    if (v.length > 20000) throw new HttpError(400, "A text value is too long");
    if (/^\s*(javascript|vbscript):/i.test(v) || /^\s*data:(?!image\/)/i.test(v)) throw new HttpError(400, "Unsafe URL detected and rejected");
    return v.replace(/<\s*\/?\s*(script|iframe|object|embed|style|link|meta)[^>]*>/gi, "");
  }
  if (Array.isArray(v)) {
    if (v.length > 2000) throw new HttpError(400, "Too many items");
    return v.map((x) => clean(x, depth + 1));
  }
  if (v && typeof v === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      if (k === "__proto__" || k === "constructor" || k === "prototype") continue;
      out[k] = clean(val, depth + 1);
    }
    return out;
  }
  return v;
}

function validateContent(key: string, data: unknown): unknown {
  if (ARRAY_KEYS.includes(key)) {
    if (!Array.isArray(data)) throw new HttpError(400, `${key} must be a list`);
    const ids = new Set<string>();
    const out = (clean(data) as Record<string, unknown>[]).map((item) => {
      if (!item || typeof item !== "object" || typeof item.id !== "string" || !item.id) throw new HttpError(400, `Every ${key} item needs an id`);
      if (ids.has(item.id)) throw new HttpError(400, `Duplicate id in ${key}`);
      ids.add(item.id);
      if ("status" in item && !STATUSES.includes(item.status as string)) item.status = "draft";
      return item;
    });
    if (key === "events") {
      const slugs = new Set<string>();
      for (const e of out) {
        const slug = String(e.slug ?? "");
        if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) throw new HttpError(400, `Event "${e.title}" needs a valid URL slug`);
        if (slugs.has(slug)) throw new HttpError(400, `Duplicate event slug: ${slug}`);
        slugs.add(slug);
      }
    }
    return out;
  }
  if (OBJECT_KEYS.includes(key)) {
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new HttpError(400, `${key} must be an object`);
    const o = clean(data) as Record<string, unknown>;
    if (key === "appearance") {
      for (const c of ["accent", "accent2", "bgDark"]) if (!HEX.test(String(o[c]))) throw new HttpError(400, `Invalid colour for ${c}`);
    }
    return o;
  }
  throw new HttpError(400, "Unknown content key");
}

async function saveContent(key: string, data: unknown, email: string, req: VercelRequest, auditAction = "content.save") {
  const prev = await query<{ data: unknown }>(`SELECT data FROM content WHERE key = $1`, [key]);
  if (prev[0]) {
    await query(`INSERT INTO content_revisions (key, data, created_by) VALUES ($1, $2::jsonb, $3)`, [key, JSON.stringify(prev[0].data), email]);
    await query(`DELETE FROM content_revisions WHERE key = $1 AND id NOT IN (SELECT id FROM content_revisions WHERE key = $1 ORDER BY id DESC LIMIT 30)`, [key]);
  }
  await query(
    `INSERT INTO content (key, data, updated_at, updated_by) VALUES ($1, $2::jsonb, now(), $3)
     ON CONFLICT (key) DO UPDATE SET data = EXCLUDED.data, updated_at = now(), updated_by = EXCLUDED.updated_by`,
    [key, JSON.stringify(data), email],
  );
  await audit(email, auditAction, key, req);
}

/* ---------- Cloudinary ---------- */
function cloudinary() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) throw new HttpError(501, "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET.");
  return { cloudName, apiKey, apiSecret };
}
const sign = (params: Record<string, string | number>, secret: string) =>
  crypto.createHash("sha1").update(Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join("&") + secret).digest("hex");

/* ---------- handler ---------- */
export default wrap(async (req: VercelRequest, res: VercelResponse) => {
  res.setHeader("Cache-Control", "no-store");
  const action = String(req.query.action ?? "");
  const b = req.method === "GET" ? {} : body<Record<string, unknown>>(req);
  const ip = clientIp(req);

  /* ===== public auth endpoints ===== */
  if (action === "login" && req.method === "POST") {
    const email = str(b.email, 200).toLowerCase();
    const password = typeof b.password === "string" ? b.password.slice(0, 200) : "";
    if (!email || !password) throw new HttpError(400, "Email and password are required");

    const fails = await query<{ n: string }>(
      `SELECT count(*)::text AS n FROM login_history WHERE success = false AND created_at > now() - interval '15 minutes' AND (ip = $1 OR lower(email) = $2)`,
      [ip, email],
    );
    if (Number(fails[0]?.n) >= 5) throw new HttpError(429, "Too many failed attempts. Please wait 15 minutes and try again.");

    await ensureBootstrapAdmin();
    const users = await query<{ id: string; password_hash: string }>(`SELECT id, password_hash FROM admin_users WHERE lower(email) = $1`, [email]);
    const user = users[0];
    const ok = await bcrypt.compare(password, user?.password_hash ?? (await dummyHash()));
    await query(`INSERT INTO login_history (email, success, reason, ip, user_agent) VALUES ($1,$2,$3,$4,$5)`, [
      email, Boolean(user && ok), user && ok ? null : "invalid credentials", ip, String(req.headers["user-agent"] ?? "").slice(0, 300),
    ]);
    if (!user || !ok) throw new HttpError(401, "Invalid email or password");
    await createSession(req, res, user.id);
    await query(`UPDATE admin_users SET last_login_at = now() WHERE id = $1`, [user.id]);
    await audit(email, "auth.login", "Signed in", req);
    return send(res, 200, { ok: true, email });
  }

  if (action === "forgot" && req.method === "POST") {
    const email = str(b.email, 200).toLowerCase();
    const users = await query<{ id: string }>(`SELECT id FROM admin_users WHERE lower(email) = $1`, [email]);
    if (users[0] && emailEnabled()) {
      const recent = await query<{ n: string }>(`SELECT count(*)::text AS n FROM password_resets WHERE user_id = $1 AND created_at > now() - interval '1 hour'`, [users[0].id]);
      if (Number(recent[0]?.n) < 3) {
        const token = randomToken();
        await query(`INSERT INTO password_resets (token_hash, user_id, expires_at) VALUES ($1,$2, now() + interval '30 minutes')`, [sha256(token), users[0].id]);
        const base = (process.env.SITE_URL || `https://${req.headers.host}`).replace(/\/$/, "");
        const link = `${base}/admin/reset?token=${token}`;
        await sendEmail({ to: email, subject: "Reset your portfolio admin password", html: `<p>Use the link below to reset your admin password. It expires in 30 minutes.</p><p><a href="${escapeHtml(link)}">${escapeHtml(link)}</a></p><p>If you didn't request this, ignore this email.</p>` });
        await audit(email, "auth.forgot", "Password reset requested", req);
      }
    }
    // Always the same response: never reveal whether an account exists.
    return send(res, 200, { ok: true, emailConfigured: emailEnabled() });
  }

  if (action === "reset" && req.method === "POST") {
    const token = str(b.token, 200);
    const password = typeof b.password === "string" ? b.password : "";
    const problem = passwordProblem(password);
    if (problem) throw new HttpError(400, problem);
    const rows = await query<{ user_id: string; email: string }>(
      `SELECT r.user_id, u.email FROM password_resets r JOIN admin_users u ON u.id = r.user_id WHERE r.token_hash = $1 AND r.used = false AND r.expires_at > now()`,
      [sha256(token)],
    );
    if (!rows[0]) throw new HttpError(400, "This reset link is invalid or has expired.");
    await query(`UPDATE admin_users SET password_hash = $1 WHERE id = $2`, [await hashPassword(password), rows[0].user_id]);
    await query(`UPDATE password_resets SET used = true WHERE token_hash = $1`, [sha256(token)]);
    await query(`DELETE FROM admin_sessions WHERE user_id = $1`, [rows[0].user_id]);
    await audit(rows[0].email, "auth.reset", "Password reset via email link", req);
    return send(res, 200, { ok: true });
  }

  /* ===== everything below requires an authenticated admin ===== */
  const me = await requireAdmin(req);

  switch (`${req.method} ${action}`) {
    case "GET me":
      return send(res, 200, {
        email: me.email, role: me.role,
        cloudinary: Boolean(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET),
        emailEnabled: emailEnabled(),
      });

    case "POST logout":
      await query(`DELETE FROM admin_sessions WHERE id = $1`, [me.sessionId]);
      clearSessionCookie(res);
      await audit(me.email, "auth.logout", "Signed out", req);
      return send(res, 200, { ok: true });

    case "POST change-password": {
      const current = typeof b.current === "string" ? b.current : "";
      const next = typeof b.next === "string" ? b.next : "";
      const problem = passwordProblem(next);
      if (problem) throw new HttpError(400, problem);
      const u = await query<{ password_hash: string }>(`SELECT password_hash FROM admin_users WHERE id = $1`, [me.userId]);
      if (!u[0] || !(await bcrypt.compare(current, u[0].password_hash))) throw new HttpError(400, "Current password is incorrect");
      await query(`UPDATE admin_users SET password_hash = $1 WHERE id = $2`, [await hashPassword(next), me.userId]);
      await query(`DELETE FROM admin_sessions WHERE user_id = $1 AND id <> $2`, [me.userId, me.sessionId]);
      await audit(me.email, "auth.password", "Password changed; other sessions revoked", req);
      return send(res, 200, { ok: true });
    }

    case "GET content": {
      const rows = await query<{ key: string; data: unknown; updated_at: string; updated_by: string | null }>(`SELECT key, data, updated_at, updated_by FROM content`);
      const content: Record<string, unknown> = {};
      const meta: Record<string, { updatedAt: string; updatedBy: string | null }> = {};
      for (const r of rows) {
        content[r.key] = r.data;
        meta[r.key] = { updatedAt: r.updated_at, updatedBy: r.updated_by };
      }
      return send(res, 200, { content, meta });
    }

    case "POST save": {
      const key = str(b.key, 50);
      const data = validateContent(key, b.data);
      await saveContent(key, data, me.email, req);
      return send(res, 200, { ok: true, data });
    }

    case "GET revisions": {
      const key = str(req.query.key, 50);
      const rows = await query(`SELECT id, created_by, created_at, jsonb_typeof(data) AS kind, CASE WHEN jsonb_typeof(data)='array' THEN jsonb_array_length(data) ELSE NULL END AS items FROM content_revisions WHERE key = $1 ORDER BY id DESC LIMIT 30`, [key]);
      return send(res, 200, { revisions: rows });
    }

    case "POST restore": {
      const id = Number(b.id);
      const rows = await query<{ key: string; data: unknown }>(`SELECT key, data FROM content_revisions WHERE id = $1`, [id]);
      if (!rows[0]) throw new HttpError(404, "Revision not found");
      await saveContent(rows[0].key, rows[0].data, me.email, req, "content.restore");
      return send(res, 200, { ok: true, key: rows[0].key, data: rows[0].data });
    }

    case "GET stats": {
      const rows = await query<{ key: string; data: unknown; updated_at: string; updated_by: string | null }>(`SELECT key, data, updated_at, updated_by FROM content ORDER BY updated_at DESC`);
      const msgs = await query<{ status: string; n: string }>(`SELECT status, count(*)::text AS n FROM messages GROUP BY status`);
      const get = (k: string) => (rows.find((r) => r.key === k)?.data as Record<string, unknown>[] | undefined) ?? null;
      return send(res, 200, {
        saved: Object.fromEntries(["projects", "certifications", "events", "skills"].map((k) => [k, get(k)])),
        recent: rows.slice(0, 8).map((r) => ({ key: r.key, updatedAt: r.updated_at, updatedBy: r.updated_by })),
        lastUpdated: rows[0]?.updated_at ?? null,
        messages: Object.fromEntries(msgs.map((m) => [m.status, Number(m.n)])),
      });
    }

    case "GET messages": {
      const q = str(req.query.q, 100);
      const status = str(req.query.status, 20);
      const from = str(req.query.from, 10);
      const to = str(req.query.to, 10);
      const where: string[] = [];
      const params: unknown[] = [];
      if (q) { params.push(`%${q}%`); where.push(`(name ILIKE $${params.length} OR email ILIKE $${params.length} OR subject ILIKE $${params.length} OR message ILIKE $${params.length})`); }
      if (["unread", "read", "archived"].includes(status)) { params.push(status); where.push(`status = $${params.length}`); }
      else where.push(`status <> 'archived'`);
      if (/^\d{4}-\d{2}-\d{2}$/.test(from)) { params.push(from); where.push(`created_at >= $${params.length}::date`); }
      if (/^\d{4}-\d{2}-\d{2}$/.test(to)) { params.push(to); where.push(`created_at < ($${params.length}::date + 1)`); }
      const messages = await query(`SELECT id, name, email, subject, message, status, created_at FROM messages ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY created_at DESC LIMIT 200`, params);
      const counts = await query<{ status: string; n: string }>(`SELECT status, count(*)::text AS n FROM messages GROUP BY status`);
      return send(res, 200, { messages, counts: Object.fromEntries(counts.map((c) => [c.status, Number(c.n)])) });
    }

    case "POST message-update": {
      const status = str(b.status, 20);
      if (!["unread", "read", "archived"].includes(status)) throw new HttpError(400, "Invalid status");
      await query(`UPDATE messages SET status = $1 WHERE id = $2`, [status, Number(b.id)]);
      await audit(me.email, "message.update", `#${Number(b.id)} → ${status}`, req);
      return send(res, 200, { ok: true });
    }

    case "POST message-delete":
      await query(`DELETE FROM messages WHERE id = $1`, [Number(b.id)]);
      await audit(me.email, "message.delete", `#${Number(b.id)}`, req);
      return send(res, 200, { ok: true });

    case "POST message-reply": {
      if (!emailEnabled()) throw new HttpError(501, "Email is not configured (set RESEND_API_KEY). Use the mail-app reply button instead.");
      const rows = await query<{ email: string; subject: string }>(`SELECT email, subject FROM messages WHERE id = $1`, [Number(b.id)]);
      if (!rows[0]) throw new HttpError(404, "Message not found");
      const text = str(b.text, 5000);
      if (text.length < 2) throw new HttpError(400, "Reply is empty");
      const ok = await sendEmail({ to: rows[0].email, subject: `Re: ${rows[0].subject}`, html: `<p style="white-space:pre-wrap">${escapeHtml(text)}</p>`, replyTo: process.env.CONTACT_TO_EMAIL || me.email });
      if (!ok) throw new HttpError(502, "The email provider rejected the message");
      await query(`UPDATE messages SET status = 'read' WHERE id = $1 AND status = 'unread'`, [Number(b.id)]);
      await audit(me.email, "message.reply", `#${Number(b.id)}`, req);
      return send(res, 200, { ok: true });
    }

    case "GET logs": {
      const logins = await query(`SELECT id, email, success, reason, ip, user_agent, created_at FROM login_history ORDER BY id DESC LIMIT 50`);
      const audits = await query(`SELECT id, user_email, action, detail, ip, created_at FROM audit_logs ORDER BY id DESC LIMIT 100`);
      const sessions = await query(`SELECT id, ip, user_agent, created_at, last_seen_at FROM admin_sessions WHERE user_id = $1 AND expires_at > now() ORDER BY last_seen_at DESC`, [me.userId]);
      return send(res, 200, { logins, audits, sessions, currentSession: me.sessionId });
    }

    case "POST sign-upload": {
      const c = cloudinary();
      const type = str(b.type, 60);
      const size = Number(b.size);
      const isImg = IMAGE_MIME.includes(type);
      if (!isImg && type !== "application/pdf") throw new HttpError(400, "Unsupported file type");
      if (!(size > 0) || size > (isImg ? 15 : 10) * 1024 * 1024) throw new HttpError(400, "File is too large");
      const folder = `portfolio/${str(b.folder, 40).replace(/[^a-z0-9/_-]/gi, "") || "misc"}`;
      const timestamp = Math.floor(Date.now() / 1000);
      const signature = sign({ allowed_formats: ALLOWED_FORMATS, folder, timestamp }, c.apiSecret);
      return send(res, 200, { cloudName: c.cloudName, apiKey: c.apiKey, timestamp, signature, folder, allowedFormats: ALLOWED_FORMATS });
    }

    case "POST media-add": {
      const asset = clean(b.asset) as Record<string, unknown>;
      if (!asset || typeof asset.url !== "string" || !asset.url.startsWith("https://res.cloudinary.com/")) throw new HttpError(400, "Invalid media asset");
      const rows = await query<{ data: unknown[] }>(`SELECT data FROM content WHERE key = 'media'`);
      const list = [asset, ...(rows[0]?.data ?? [])];
      await saveContent("media", list, me.email, req, "media.add");
      return send(res, 200, { ok: true });
    }

    case "POST media-delete": {
      const publicId = str(b.publicId, 300);
      if (publicId) {
        try {
          const c = cloudinary();
          const timestamp = Math.floor(Date.now() / 1000);
          const params = new URLSearchParams({ public_id: publicId, timestamp: String(timestamp), api_key: c.apiKey, signature: sign({ public_id: publicId, timestamp }, c.apiSecret) });
          await fetch(`https://api.cloudinary.com/v1_1/${c.cloudName}/image/destroy`, { method: "POST", body: params });
        } catch (e) {
          console.error("Cloudinary delete failed", e);
        }
      }
      await audit(me.email, "media.delete", publicId, req);
      return send(res, 200, { ok: true });
    }

    default:
      throw new HttpError(404, "Unknown action");
  }
});
