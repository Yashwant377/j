import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, ExternalLink, Layers, Lightbulb, ListChecks, Star } from "lucide-react";
import { Button, Container, EmptyState, Reveal, SectionHeading } from "@/components/ui/primitives";
import { Modal } from "@/components/ui/Modal";
import { Lightbox } from "@/components/ui/Lightbox";
import { GithubIcon } from "@/components/ui/GithubIcon";
import { techLogos } from "@/lib/icons";
import { useContent } from "@/lib/content";
import { useSection } from "@/hooks/useSection";
import { safeUrl, thumb } from "@/lib/utils";
import { cn } from "@/utils/cn";
import type { Project, ProjectState } from "@/types";

const STATE: Record<ProjectState, { label: string; cls: string }> = {
  concept: { label: "Concept · planned", cls: "border-violet-400/30 bg-violet-400/10 text-violet-400" },
  "in-progress": { label: "In progress", cls: "border-amber-400/30 bg-amber-400/10 text-amber-400" },
  completed: { label: "Completed", cls: "border-emerald-400/30 bg-emerald-400/10 text-emerald-500" },
};

const ALIAS: Record<string, string> = { expressjs: "express", oci: "oracle", kalilinux: "kali", cplusplus: "cpp", aws: "aws", gcp: "gcp" };
const logoFor = (tag: string) => {
  const k = tag.toLowerCase().replace(/[^a-z0-9]/g, "");
  return techLogos[ALIAS[k] ?? k];
};

function TechChip({ t }: { t: string }) {
  const logo = logoFor(t);
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-xs font-medium text-muted">
      {logo && <img src={logo} alt="" className="h-3.5 w-3.5 rounded-sm bg-white object-contain p-px" loading="lazy" />}
      {t}
    </span>
  );
}

function Thumb({ p, big }: { p: Project; big?: boolean }) {
  return (
    <div className={cn("relative overflow-hidden bg-gradient-to-br from-accent/15 via-bg2 to-accent2/15", big ? "aspect-[16/8]" : "aspect-[16/9]")}>
      {p.thumbnail ? (
        <img src={thumb(p.thumbnail, big ? 1200 : 700)} alt={`${p.title} thumbnail`} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
      ) : (
        <>
          <div className="bg-grid absolute inset-0 opacity-60" aria-hidden />
          <div className="absolute inset-0 grid place-items-center">
            <div className="flex items-center gap-2">
              {p.tech.slice(0, 4).map((t) => {
                const l = logoFor(t);
                return l ? <span key={t} className="grid h-11 w-11 place-items-center rounded-xl bg-white shadow-lg"><img src={l} alt="" className="h-7 w-7 object-contain" /></span> : null;
              })}
              {!p.tech.some((t) => logoFor(t)) && <Layers size={36} className="text-accent/70" />}
            </div>
          </div>
        </>
      )}
      <span className={cn("absolute left-3 top-3 rounded-full border px-2.5 py-1 text-[11px] font-semibold backdrop-blur", STATE[p.projectState].cls)}>{STATE[p.projectState].label}</span>
      {p.featured && <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-bg/70 px-2.5 py-1 text-[11px] font-semibold text-accent backdrop-blur"><Star size={11} /> Featured</span>}
    </div>
  );
}

export function ProjectDetail({ p }: { p: Project }) {
  const [lb, setLb] = useState<number | null>(null);
  const planned = p.projectState === "concept";
  return (
    <div className="space-y-6">
      <div className="-mx-5 -mt-5 overflow-hidden"><Thumb p={p} big /></div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-widest text-accent">{p.category}</p>
        <p className="mt-2 text-sm leading-relaxed text-muted">{p.summary}</p>
        {planned && <p className="mt-3 rounded-xl border border-violet-400/25 bg-violet-400/10 px-3 py-2 text-xs text-violet-400">This is a project concept. Implementation and repository will be linked here once available.</p>}
      </div>
      <div className="flex flex-wrap gap-1.5">{p.tech.map((t) => <TechChip key={t} t={t} />)}</div>
      {p.features.length > 0 && (
        <div><h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-fg"><ListChecks size={16} className="text-accent" /> {planned ? "Planned features" : "Key features"}</h3>
          <ul className="grid gap-1.5 text-sm text-muted sm:grid-cols-2">{p.features.map((f) => <li key={f} className="flex gap-2"><span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />{f}</li>)}</ul></div>
      )}
      {p.architecture && <div><h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-fg"><Layers size={16} className="text-accent" /> Architecture overview</h3><p className="rounded-xl border border-line bg-surface p-3 font-mono text-xs leading-relaxed text-muted">{p.architecture}</p></div>}
      {p.learned && <div><h3 className="mb-2 flex items-center gap-2 text-sm font-semibold text-fg"><Lightbulb size={16} className="text-accent" /> {planned ? "Learning goals" : "What I learned"}</h3><p className="text-sm text-muted">{p.learned}</p></div>}
      {p.screenshots.length > 0 && (
        <div><h3 className="mb-2 text-sm font-semibold text-fg">Screenshots</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">{p.screenshots.map((s, i) => (
            <button key={s.id} onClick={() => setLb(i)} className="overflow-hidden rounded-xl border border-line"><img src={thumb(s.url, 400)} alt={s.alt || s.caption || p.title} loading="lazy" className="aspect-video w-full object-cover transition hover:scale-105" /></button>))}</div>
          <Lightbox images={p.screenshots} index={lb} onClose={() => setLb(null)} onChange={setLb} />
        </div>
      )}
      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        {p.github ? <Button href={p.github} external variant="secondary" icon={<GithubIcon size={16} />}>GitHub repository</Button> : <span className="btn btn-ghost cursor-default opacity-60"><GithubIcon size={16} /> Repository coming soon</span>}
        {p.demo ? <Button href={p.demo} external icon={<ExternalLink size={16} />}>Live demo</Button> : <span className="btn btn-ghost cursor-default opacity-60">Live demo not available</span>}
      </div>
    </div>
  );
}

export function Projects() {
  const { content } = useContent();
  const cfg = useSection("projects");
  const [cat, setCat] = useState("All");
  const [open, setOpen] = useState<Project | null>(null);
  const cats = useMemo(() => ["All", ...Array.from(new Set(content.projects.map((p) => p.category)))], [content.projects]);
  const list = [...content.projects].sort((a, b) => Number(b.featured) - Number(a.featured)).filter((p) => cat === "All" || p.category === cat);

  return (
    <section id="projects" className="section-y relative">
      <Container>
        <SectionHeading eyebrow={cfg.eyebrow} title={cfg.title} description={cfg.description} />
        <Reveal className="mb-10 flex flex-wrap justify-center gap-2">
          {cats.map((c) => (
            <button key={c} onClick={() => setCat(c)} aria-pressed={cat === c} className={cn("rounded-full border px-4 py-2 text-sm font-medium transition", cat === c ? "border-accent/60 bg-accent/10 text-accent" : "border-line bg-surface text-muted hover:text-fg")}>{c}</button>
          ))}
        </Reveal>

        {list.length === 0 ? (
          <EmptyState icon={<Layers size={20} />} title="No projects in this category yet" text="Try another category." />
        ) : (
          <motion.div layout className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <AnimatePresence mode="popLayout">
              {list.map((p) => (
                <motion.article layout key={p.id} initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.35 }} whileHover={{ y: -5 }} className="card card-hover group flex flex-col overflow-hidden">
                  <button onClick={() => setOpen(p)} className="text-left" aria-label={`Open details for ${p.title}`}>
                    <Thumb p={p} />
                  </button>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-accent">{p.category}</p>
                    <h3 className="mt-1.5 font-display text-lg font-semibold leading-snug text-fg">{p.title}</h3>
                    <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">{p.summary}</p>
                    <div className="mt-4 flex flex-wrap gap-1.5">{p.tech.slice(0, 4).map((t) => <TechChip key={t} t={t} />)}{p.tech.length > 4 && <span className="px-1 py-1 text-xs text-muted">+{p.tech.length - 4}</span>}</div>
                    <div className="mt-auto flex items-center gap-2 pt-5">
                      <button onClick={() => setOpen(p)} className="btn btn-secondary btn-sm">Details <ArrowUpRight size={14} /></button>
                      {p.github && <a href={safeUrl(p.github)} target="_blank" rel="noopener noreferrer" aria-label="GitHub repository" className="grid h-9 w-9 place-items-center rounded-full border border-line text-muted hover:text-accent"><GithubIcon size={16} /></a>}
                      {p.demo && <a href={safeUrl(p.demo)} target="_blank" rel="noopener noreferrer" aria-label="Live demo" className="grid h-9 w-9 place-items-center rounded-full border border-line text-muted hover:text-accent"><ExternalLink size={16} /></a>}
                    </div>
                  </div>
                </motion.article>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </Container>
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.title} wide>
        {open && <ProjectDetail p={open} />}
      </Modal>
    </section>
  );
}
