import type { VercelRequest, VercelResponse } from "@vercel/node";

export class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function send(res: VercelResponse, status: number, data: unknown) {
  res.status(status).setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.send(JSON.stringify(data));
}

type Handler = (req: VercelRequest, res: VercelResponse) => Promise<void>;

export function wrap(fn: Handler): Handler {
  return async (req, res) => {
    try {
      await fn(req, res);
    } catch (e) {
      if (e instanceof HttpError) return send(res, e.status, { error: e.message });
      console.error(e);
      send(res, 500, { error: "Internal server error" });
    }
  };
}

export function clientIp(req: VercelRequest): string {
  const fwd = req.headers["x-forwarded-for"];
  const raw = (Array.isArray(fwd) ? fwd[0] : fwd) ?? (req.headers["x-real-ip"] as string | undefined) ?? req.socket?.remoteAddress ?? "unknown";
  return String(raw).split(",")[0].trim().slice(0, 64);
}

export function body<T = Record<string, unknown>>(req: VercelRequest): T {
  const b = req.body;
  if (b && typeof b === "object") return b as T;
  if (typeof b === "string") {
    try {
      return JSON.parse(b) as T;
    } catch {
      throw new HttpError(400, "Invalid JSON body");
    }
  }
  return {} as T;
}

export const str = (v: unknown, max = 500): string => (typeof v === "string" ? v.trim().slice(0, max) : "");

export function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
