export function uid(prefix = "id"): string {
  const r =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `${prefix}-${r}`;
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

/** Only allow safe URL schemes — blocks javascript:, data: (non-image) and similar. */
export function safeUrl(url: string | undefined | null): string {
  if (!url) return "";
  const u = url.trim();
  if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(u)) return u;
  if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(u)) return `https://${u}`;
  return "";
}

export function fmtDate(iso: string | undefined, opts?: Intl.DateTimeFormatOptions): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return new Intl.DateTimeFormat("en-IN", opts ?? { year: "numeric", month: "short", day: "numeric" }).format(d);
}

export function fmtBytes(n: number): string {
  if (!n) return "—";
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function move<T>(arr: T[], from: number, to: number): T[] {
  if (to < 0 || to >= arr.length) return arr;
  const copy = [...arr];
  const [it] = copy.splice(from, 1);
  copy.splice(to, 0, it);
  return copy;
}

/** Cloudinary on-the-fly thumbnail (auto format/quality). Other URLs are returned unchanged. */
export function thumb(url: string, width = 600): string {
  if (!url) return "";
  if (url.includes("res.cloudinary.com") && url.includes("/image/upload/") && !url.includes("/upload/f_auto")) {
    return url.replace("/image/upload/", `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
  }
  return url;
}
