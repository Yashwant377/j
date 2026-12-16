import type { VercelRequest, VercelResponse } from "@vercel/node";
import { query } from "./_lib/db.js";
import { HttpError, send, wrap } from "./_lib/http.js";

/** Public, read-only: returns only published content. Drafts/archived items and the media library never leave the server. */
export default wrap(async (req: VercelRequest, res: VercelResponse) => {
  if (req.method !== "GET") throw new HttpError(405, "Method not allowed");
  const rows = await query<{ key: string; data: unknown }>(`SELECT key, data FROM content WHERE key <> 'media'`);
  const content: Record<string, unknown> = {};
  for (const r of rows) {
    content[r.key] = Array.isArray(r.data)
      ? (r.data as { status?: string }[]).filter((i) => !i || typeof i !== "object" || i.status === undefined || i.status === "published")
      : r.data;
  }
  res.setHeader("Cache-Control", "public, s-maxage=15, stale-while-revalidate=120");
  send(res, 200, { content });
});
