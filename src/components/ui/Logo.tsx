import { useId } from "react";

/** Brand monogram "YM" — colours follow the admin-chosen accent colours. */
export function Logo({ size = 36, className = "" }: { size?: number; className?: string }) {
  const id = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} role="img" aria-label="Yashwant Kumar Mahto logo">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" style={{ stopColor: "var(--accent)" }} />
          <stop offset="1" style={{ stopColor: "var(--accent2)" }} />
        </linearGradient>
      </defs>
      <rect x="1.5" y="1.5" width="61" height="61" rx="16" style={{ fill: "var(--bg2)" }} />
      <rect x="3" y="3" width="58" height="58" rx="14.5" fill="none" stroke={`url(#${id})`} strokeWidth="3" />
      <path
        d="M14 18l9 14v14M32 46V18l9 14 9-14v28"
        fill="none"
        stroke={`url(#${id})`}
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
