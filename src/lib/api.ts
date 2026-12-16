export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

/**
 * Small fetch wrapper for the serverless API.
 * - always sends the CSRF-guard header and same-origin cookies
 * - detects "no backend" (static host returning index.html) and reports it clearly
 */
export async function api<T = unknown>(
  path: string,
  opts: { method?: string; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      method: opts.method ?? (opts.body ? "POST" : "GET"),
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "portfolio",
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      signal: opts.signal,
    });
  } catch {
    throw new ApiError("Network error — please check your connection.", 0);
  }
  const type = res.headers.get("content-type") ?? "";
  if (!type.includes("application/json")) {
    throw new ApiError(
      "Backend not reachable. The API runs on Vercel serverless functions with a Neon database (see README).",
      res.status || 0,
    );
  }
  const data = await res.json();
  if (!res.ok) throw new ApiError(data?.error ?? `Request failed (${res.status})`, res.status);
  return data as T;
}

export const errMsg = (e: unknown): string => (e instanceof Error ? e.message : "Something went wrong");
