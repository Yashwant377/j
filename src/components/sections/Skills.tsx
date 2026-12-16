import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BadgeCheck } from "lucide-react";
import { Container, Reveal, SectionHeading } from "@/components/ui/primitives";
import { TechIcon, brandColor } from "@/lib/icons";
import { useContent } from "@/lib/content";
import { useSection } from "@/hooks/useSection";
import { cn } from "@/utils/cn";
import type { Skill } from "@/types";

const CERTIFIED = new Set(["aws", "oracle"]);

function SkillCard({ s, i }: { s: Skill; i: number }) {
  const brand = brandColor(s.icon) ?? "var(--accent)";
  const lucide = s.icon.startsWith("lucide:");
  return (
    <motion.li
      layout
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.35, delay: Math.min(i * 0.025, 0.4) }}
      whileHover={{ y: -4 }}
      className="card group relative flex items-center gap-3.5 overflow-hidden p-3.5 sm:p-4"
      style={{ ["--brand" as string]: brand }}
    >
      <span
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{ background: `radial-gradient(120px circle at 20% 50%, color-mix(in srgb, ${brand} 22%, transparent), transparent 70%)`, boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${brand} 55%, transparent)`, borderRadius: "var(--r)" }}
        aria-hidden
      />
      <span className="absolute inset-x-4 bottom-0 h-[2px] rounded-full opacity-60 transition-all duration-300 group-hover:inset-x-0 group-hover:opacity-100" style={{ background: brand }} aria-hidden />
      <span className={cn("relative grid h-11 w-11 shrink-0 place-items-center rounded-xl ring-1 ring-black/5 transition-transform duration-300 group-hover:scale-110", lucide ? "bg-accent/10" : "bg-white")}>
        <TechIcon icon={s.icon} name={s.name} size={26} />
      </span>
      <span className="relative min-w-0">
        <span className="block truncate text-sm font-semibold text-fg">{s.name}</span>
        {CERTIFIED.has(s.icon) && (
          <span className="mt-0.5 flex items-center gap-1 text-[11px] font-medium text-accent">
            <BadgeCheck size={12} /> Certified
          </span>
        )}
      </span>
    </motion.li>
  );
}

export function Skills() {
  const { content } = useContent();
  const cfg = useSection("skills");
  const cats = content.skillCategories;
  const [active, setActive] = useState("all");
  const visibleCats = cats.filter((c) => (active === "all" || c.id === active) && content.skills.some((s) => s.category === c.id));

  return (
    <section id="skills" className="section-y relative bg-bg2/30">
      <Container>
        <SectionHeading eyebrow={cfg.eyebrow} title={cfg.title} description={cfg.description} />

        <Reveal className="mb-10 flex flex-wrap justify-center gap-2" >
          {[{ id: "all", name: "All" }, ...cats].map((c) => (
            <button
              key={c.id}
              onClick={() => setActive(c.id)}
              className={cn(
                "rounded-full border px-4 py-2 text-sm font-medium transition",
                active === c.id ? "border-accent/60 bg-accent/10 text-accent" : "border-line bg-surface text-muted hover:text-fg",
              )}
              aria-pressed={active === c.id}
            >
              {c.name}
            </button>
          ))}
        </Reveal>

        <div className="space-y-10">
          <AnimatePresence mode="popLayout">
            {visibleCats.map((c) => (
              <motion.div key={c.id} layout initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <h3 className="mb-4 flex items-center gap-3 font-display text-sm font-semibold uppercase tracking-widest text-fg">
                  {c.name}
                  <span className="h-px flex-1 bg-line" />
                </h3>
                <ul className="grid grid-cols-1 gap-3 min-[420px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                  {content.skills.filter((s) => s.category === c.id).map((s, i) => (
                    <SkillCard key={s.id} s={s} i={i} />
                  ))}
                </ul>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </Container>
    </section>
  );
}
