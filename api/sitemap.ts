import type { VercelRequest, VercelResponse } from "@vercel/node";
import { query } from "./_lib/db.js";
import { escapeHtml, wrap } from "./_lib/http.js";

/** Dynamic sitemap.xml (rewritten from /sitemap.xml) — includes every published event page. */
export default wrap(async (_req: VercelRequest, res: VercelResponse) => {
  const rows = await query<{ key: string; data: Record<string, unknown> | Record<string, unknown>[] }>(
    `SELECT key, data FROM content WHERE key IN ('events','seo')`,
  );
  const seo = (rows.find((r) => r.key === "seo")?.data ?? {}) as { siteUrl?: string };
  const base = (process.env.SITE_URL || seo.siteUrl || "https://yashwant-portfolio.vercel.app").replace(/\/$/, "");
  const events = ((rows.find((r) => r.key === "events")?.data ?? []) as { slug?: string; status?: string; date?: string }[]).filter(
    (e) => e.status === "published" && e.slug,
  );
  const urls = [
    `<url><loc>${escapeHtml(base)}/</loc><changefreq>monthly</changefreq><priority>1.0</priority></url>`,
    ...(events.length ? [`<url><loc>${escapeHtml(base)}/events</loc><changefreq>weekly</changefreq><priority>0.7</priority></url>`] : []),
    ...events.map((e) => `<url><loc>${escapeHtml(base)}/events/${encodeURIComponent(e.slug!)}</loc>${e.date ? `<lastmod>${escapeHtml(e.date.slice(0, 10))}</lastmod>` : ""}<priority>0.5</priority></url>`),
  ];
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, s-maxage=3600, stale-while-revalidate=86400");
  res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join("")}</urlset>`);
});
