import { useContent } from "@/lib/content";
import type { SectionId } from "@/types";

export function useSection(id: SectionId) {
  const { content } = useContent();
  return content.sections.find((s) => s.id === id) ?? { id, enabled: true, eyebrow: "", title: "", description: "" };
}

/** Smooth-scroll to a section id (without touching the router hash). */
export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (!el) return false;
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
  return true;
}
