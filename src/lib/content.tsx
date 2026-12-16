import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { MotionConfig } from "framer-motion";
import { defaultContent } from "@/data/defaultContent";
import type { Appearance, Content } from "@/types";
import { api } from "./api";

type Source = "loading" | "live" | "defaults";
type Theme = "dark" | "light";

interface Ctx {
  content: Content;
  source: Source;
  reload: () => Promise<void>;
  theme: Theme;
  toggleTheme: () => void;
}

const ContentCtx = createContext<Ctx | null>(null);
const CACHE_KEY = "ym-content-v1";
const OBJECT_KEYS: (keyof Content)[] = ["profile", "hero", "about", "footer", "appearance", "resume", "seo"];

export function mergeContent(server: Partial<Content> | null | undefined): Content {
  const out: Record<string, unknown> = { ...defaultContent };
  if (!server) return out as unknown as Content;
  for (const [k, v] of Object.entries(server)) {
    if (v === undefined || v === null) continue;
    if (OBJECT_KEYS.includes(k as keyof Content) && typeof v === "object" && !Array.isArray(v)) {
      out[k] = { ...(defaultContent[k as keyof Content] as object), ...(v as object) };
    } else {
      out[k] = v;
    }
  }
  return out as unknown as Content;
}

const HEX = /^#[0-9a-f]{6}$/i;
export const RADIUS = { sm: "12px", md: "16px", lg: "20px", xl: "28px" };
export const FONT_HEAD = {
  space: `"Space Grotesk", "Inter", ui-sans-serif, system-ui, sans-serif`,
  inter: `"Inter", ui-sans-serif, system-ui, sans-serif`,
  jakarta: `"Plus Jakarta Sans", "Inter", ui-sans-serif, system-ui, sans-serif`,
  system: `ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif`,
};

export function applyAppearance(a: Appearance, el: HTMLElement = document.documentElement) {
  const s = el.style;
  if (HEX.test(a.accent)) s.setProperty("--accent-base", a.accent);
  if (HEX.test(a.accent2)) s.setProperty("--accent2-base", a.accent2);
  if (HEX.test(a.bgDark)) s.setProperty("--bg-base", a.bgDark);
  s.setProperty("--r", RADIUS[a.radius] ?? RADIUS.lg);
  s.setProperty("--font-head", FONT_HEAD[a.fontDisplay] ?? FONT_HEAD.space);
  el.dataset.card = a.cardStyle;
  el.dataset.btn = a.buttonStyle;
  el.dataset.spacing = a.spacing;
  el.dataset.fs = a.fontSize;
  el.dataset.motion = a.animations ? "on" : "off";
}

export function ContentProvider({ children }: { children: ReactNode }) {
  const [content, setContent] = useState<Content>(() => {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      if (raw) return mergeContent(JSON.parse(raw));
    } catch {
      /* ignore */
    }
    return defaultContent;
  });
  const [source, setSource] = useState<Source>("loading");
  const [userTheme, setUserTheme] = useState<Theme | null>(() => {
    try {
      const t = localStorage.getItem("ym-theme");
      return t === "light" || t === "dark" ? t : null;
    } catch {
      return null;
    }
  });

  const reload = useCallback(async () => {
    try {
      const res = await api<{ content: Partial<Content> }>("/api/content");
      setContent(mergeContent(res.content));
      setSource("live");
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(res.content));
      } catch {
        /* quota */
      }
    } catch {
      setSource("defaults");
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload]);

  useEffect(() => {
    applyAppearance(content.appearance);
  }, [content.appearance]);

  const theme: Theme = userTheme ?? content.appearance.theme;
  useEffect(() => {
    const r = document.documentElement;
    r.classList.toggle("dark", theme === "dark");
    r.classList.toggle("light", theme === "light");
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme === "dark" ? content.appearance.bgDark : "#f5f7fb");
  }, [theme, content.appearance.bgDark]);

  const toggleTheme = useCallback(() => {
    const next: Theme = theme === "dark" ? "light" : "dark";
    setUserTheme(next);
    try {
      localStorage.setItem("ym-theme", next);
    } catch {
      /* ignore */
    }
  }, [theme]);

  const value = useMemo(() => ({ content, source, reload, theme, toggleTheme }), [content, source, reload, theme, toggleTheme]);

  return (
    <ContentCtx.Provider value={value}>
      <MotionConfig reducedMotion={content.appearance.animations ? "user" : "always"}>{children}</MotionConfig>
    </ContentCtx.Provider>
  );
}

export function useContent(): Ctx {
  const ctx = useContext(ContentCtx);
  if (!ctx) throw new Error("useContent must be used inside ContentProvider");
  return ctx;
}
