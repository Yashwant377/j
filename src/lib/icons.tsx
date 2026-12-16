import { useState } from "react";
import {
  ArrowLeftRight,
  Award,
  BadgeCheck,
  BookOpen,
  Briefcase,
  Cable,
  Cloud,
  Code,
  Container,
  Cpu,
  Database,
  FileCode,
  Globe,
  GraduationCap,
  Layers,
  Link as LinkIcon,
  Lock,
  Mail,
  Network,
  Plug,
  Rocket,
  Router,
  Server,
  ShieldCheck,
  Sparkles,
  Target,
  Terminal,
  Waypoints,
  Workflow,
  type LucideIcon,
} from "lucide-react";

/* Bundled brand logos (src/assets/tech/<slug>.svg) — real logos in their real colours. */
const files = import.meta.glob("../assets/tech/*.svg", {
  eager: true,
  query: "?url",
  import: "default",
}) as Record<string, string>;

export const techLogos: Record<string, string> = Object.fromEntries(
  Object.entries(files).map(([p, u]) => [p.split("/").pop()!.replace(".svg", ""), u]),
);

/** Official brand colours, used for hover glows and badge tints. */
export const brandColors: Record<string, string> = {
  aws: "#FF9900",
  azure: "#0078D4",
  gcp: "#4285F4",
  oracle: "#F80000",
  docker: "#2496ED",
  kubernetes: "#326CE5",
  jenkins: "#D24939",
  githubactions: "#2088FF",
  terraform: "#7B42BC",
  ansible: "#EE0000",
  maven: "#C71A36",
  sonarqube: "#4E9BCD",
  linux: "#FCC624",
  redhat: "#EE0000",
  windows: "#0078D4",
  python: "#3776AB",
  cpp: "#00599C",
  javascript: "#F7DF1E",
  bash: "#4EAA25",
  html: "#E34F26",
  css: "#1572B6",
  react: "#61DAFB",
  nextjs: "#8b97ad",
  nodejs: "#5FA04E",
  express: "#8b97ad",
  mongodb: "#47A248",
  postgresql: "#336791",
  yaml: "#CB171E",
  typescript: "#3178C6",
  git: "#F05032",
  github: "#8b97ad",
  kali: "#2777FF",
  cisco: "#049FD9",
};

export const lucideMap: Record<string, LucideIcon> = {
  network: Network,
  router: Router,
  waypoints: Waypoints,
  "arrow-left-right": ArrowLeftRight,
  server: Server,
  globe: Globe,
  cable: Cable,
  "shield-check": ShieldCheck,
  plug: Plug,
  "graduation-cap": GraduationCap,
  "badge-check": BadgeCheck,
  sparkles: Sparkles,
  "book-open": BookOpen,
  target: Target,
  cloud: Cloud,
  rocket: Rocket,
  terminal: Terminal,
  workflow: Workflow,
  container: Container,
  "file-code": FileCode,
  code: Code,
  award: Award,
  lock: Lock,
  cpu: Cpu,
  database: Database,
  layers: Layers,
  briefcase: Briefcase,
  link: LinkIcon,
  mail: Mail,
};

export const lucideNames = Object.keys(lucideMap);

export function LucideByName({ name, className, size = 20 }: { name: string; className?: string; size?: number }) {
  const key = name.replace(/^lucide:/, "");
  const Cmp = lucideMap[key] ?? Sparkles;
  return <Cmp className={className} size={size} aria-hidden />;
}

export function brandColor(icon: string): string | undefined {
  return brandColors[icon];
}

function logoSrc(icon: string): string {
  if (!icon) return "";
  if (techLogos[icon]) return techLogos[icon];
  if (/^(https?:\/\/|\/|data:image\/)/i.test(icon)) return icon;
  return "";
}

/** Logo tile: bundled brand logo, uploaded image URL, a lucide icon, or a letter monogram. */
export function TechIcon({
  icon,
  name,
  size = 28,
  className = "",
}: {
  icon: string;
  name: string;
  size?: number;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const src = logoSrc(icon);
  if (icon?.startsWith("lucide:")) {
    return <LucideByName name={icon} size={size} className={`text-accent ${className}`} />;
  }
  if (src && !failed) {
    return (
      <img
        src={src}
        alt=""
        width={size}
        height={size}
        loading="lazy"
        decoding="async"
        onError={() => setFailed(true)}
        className={`object-contain ${className}`}
        style={{ width: size, height: size }}
      />
    );
  }
  return (
    <span
      className={`grid place-items-center rounded-md bg-accent/15 font-display font-bold text-accent ${className}`}
      style={{ width: size, height: size, fontSize: size * 0.5 }}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

/* Brand glyphs (lucide v1 dropped brand icons). */
const brandPaths: Record<string, string> = {
  github:
    "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12",
  linkedin:
    "M20.45 20.45h-3.56v-5.57c0-1.33-.03-3.04-1.85-3.04-1.86 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.79 0 0 .77 0 1.73v20.54C0 23.23.79 24 1.77 24h20.45c.98 0 1.78-.77 1.78-1.73V1.73C24 .77 23.2 0 22.22 0z",
  x: "M14.234 10.162 22.977 0h-2.072l-7.591 8.824L7.251 0H.258l9.168 13.343L.258 24H2.33l8.016-9.318L16.749 24h6.993zm-2.837 3.299-.929-1.329L3.076 1.56h3.182l5.965 8.532.929 1.329 7.754 11.09h-3.182z",
  youtube:
    "M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z",
};

export const socialIconNames = ["github", "linkedin", "x", "youtube", "mail", "badge-check", "globe", "link"];

export function SocialIcon({ name, size = 18, className }: { name: string; size?: number; className?: string }) {
  const p = brandPaths[name];
  if (p) {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} fill="currentColor" className={className} aria-hidden>
        <path d={p} />
      </svg>
    );
  }
  return <LucideByName name={name} size={size} className={className} />;
}
