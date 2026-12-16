import crypto from "node:crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { z } from "zod";
import { query } from "./_lib/db.js";
import { HttpError, body, clientIp, escapeHtml, send, wrap } from "./_lib/http.js";
import { sendEmail } from "./_lib/email.js";

const schema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.string().trim().email().max(120),
  subject: z.string().trim().min(3).max(120),
  message: z.string().trim().min(10).max(3000),
  website: z.string().optional(), // honeypot
  elapsed: z.number().optional(),
});

export default wrap(async (req: VercelRequest, res: VercelResponse) => {
  if (req.method !== "POST") throw new HttpError(405, "Method not allowed");
  const origin = req.headers.origin;
  if (origin) {
    let host = "";
    try {
      host = new URL(origin).host;
    } catch {
      /* ignore */
    }
    if (host !== req.headers.host) throw new HttpError(403, "Cross-origin request blocked");
  }

  const parsed = schema.safeParse(body(req));
  if (!parsed.success) throw new HttpError(400, "Please check the form fields and try again.");
  const d = parsed.data;

  // Spam protection: honeypot + minimum fill time. Bots get a fake success.
  if (d.website || (typeof d.elapsed === "number" && d.elapsed < 2500)) return send(res, 200, { ok: true });

  // Rate limit: 5 messages / hour / IP (hashed), 60 / hour overall.
  const ipHash = crypto.createHash("sha256").update(clientIp(req) + (process.env.SESSION_SECRET ?? "")).digest("hex");
  const recent = await query<{ n: string }>(`SELECT count(*)::text AS n FROM messages WHERE ip_hash = $1 AND created_at > now() - interval '1 hour'`, [ipHash]);
  if (Number(recent[0]?.n) >= 5) throw new HttpError(429, "Too many messages from your network. Please try again later.");
  const total = await query<{ n: string }>(`SELECT count(*)::text AS n FROM messages WHERE created_at > now() - interval '1 hour'`);
  if (Number(total[0]?.n) >= 60) throw new HttpError(429, "The inbox is busy right now. Please try again later.");

  await query(`INSERT INTO messages (name, email, subject, message, ip_hash) VALUES ($1,$2,$3,$4,$5)`, [d.name, d.email, d.subject, d.message, ipHash]);

  // Email notification (optional — message is already safely stored).
  const to = process.env.CONTACT_TO_EMAIL || process.env.ADMIN_EMAIL;
  if (to) {
    await sendEmail({
      to,
      replyTo: d.email,
      subject: `[Portfolio] ${d.subject}`,
      html: `<h2>New portfolio message</h2><p><b>From:</b> ${escapeHtml(d.name)} &lt;${escapeHtml(d.email)}&gt;</p><p><b>Subject:</b> ${escapeHtml(d.subject)}</p><hr/><p style="white-space:pre-wrap">${escapeHtml(d.message)}</p>`,
    });
  }
  send(res, 200, { ok: true });
});
