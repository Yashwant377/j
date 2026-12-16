import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowUpRight, BadgeCheck, Clock, FileText, ShieldCheck } from "lucide-react";
import { Container, EmptyState, Reveal, SectionHeading, Tag } from "@/components/ui/primitives";
import { TechIcon, brandColor } from "@/lib/icons";
import { useContent } from "@/lib/content";
import { useSection } from "@/hooks/useSection";
import { fmtDate, safeUrl, thumb } from "@/lib/utils";
import { cn } from "@/utils/cn";
import type { Certification } from "@/types";

export function CertCard({ c, i }: { c: Certification; i: number }) {
  const brand = brandColor(c.icon) ?? "var(--accent)";
  const link = safeUrl(c.url) || safeUrl(c.file) || safeUrl(c.image);
  const inProgress = c.state === "in-progress";
  const body = (
    <>
      <div className="absolute inset-x-0 top-0 h-24 opacity-60 transition-opacity group-hover:opacity-100" style={{ background: `linear-gradient(180deg, color-mix(in srgb, ${brand} 22%, transparent), transparent)` }} aria-hidden />
      <div className="relative flex items-start justify-between gap-3">
        <div className="grid h-14 w-14 place-items-center rounded-2xl bg-white shadow-lg ring-1 ring-black/5">
          {c.image ? <img src={thumb(c.image, 120)} alt="" loading="lazy" className="h-9 w-9 object-contain" /> : <TechIcon icon={c.icon} name={c.issuer} size={34} />}
        </div>
        {inProgress ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-400/10 px-2.5 py-1 text-[11px] font-semibold text-amber-400"><Clock size={12} /> In progress</span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-500"><BadgeCheck size={12} /> Certified</span>
        )}
      </div>
      <h3 className="relative mt-5 font-display text-base font-semibold leading-snug text-fg">{c.name}</h3>
      <p className="relative mt-1 text-sm text-muted">{c.issuer}</p>
      {c.description && <p className="relative mt-3 text-sm leading-relaxed text-muted">{c.description}</p>}
      <dl className="relative mt-4 space-y-1 text-xs text-muted">
        {c.issueDate && <div className="flex gap-2"><dt className="text-fg/70">Issued</dt><dd>{fmtDate(c.issueDate, { year: "numeric", month: "long" })}</dd></div>}
        {c.credentialId && <div className="flex gap-2"><dt className="text-fg/70">Credential ID</dt><dd className="break-all font-mono">{c.credentialId}</dd></div>}
      </dl>
      <div className="relative mt-4 flex flex-wrap gap-1.5">{c.tech.map((t) => <Tag key={t}>{t}</Tag>)}</div>
      <div className="relative mt-5 flex items-center gap-1.5 border-t border-line pt-4 text-sm font-medium">
        {link ? (
          <span className="flex items-center gap-1.5 text-accent">
            {c.url ? <ShieldCheck size={15} /> : <FileText size={15} />}
            {c.url ? "Verify credential" : "View certificate"}
            <ArrowUpRight size={15} className="transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </span>
        ) : (
          <span className="text-muted">Verification link not added yet</span>
        )}
      </div>
    </>
  );
  const cls = cn("card card-hover group relative block h-full overflow-hidden p-6", inProgress && "border-dashed");
  return (
    <Reveal delay={(i % 3) * 0.07} className="h-full">
      {link ? (
        <motion.a href={link} target="_blank" rel="noopener noreferrer" whileHover={{ y: -4 }} className={cls} aria-label={`${c.name} — open verification`}>
          {body}
        </motion.a>
      ) : (
        <div className={cls}>{body}</div>
      )}
    </Reveal>
  );
}

export function Certifications() {
  const { content } = useContent();
  const cfg = useSection("certifications");
  const [filter, setFilter] = useState("All");
  const done = content.certifications.filter((c) => c.state === "completed");
  const progress = content.certifications.filter((c) => c.state === "in-progress");
  const issuers = ["All", ...Array.from(new Set(done.map((c) => c.issuer.replace(/\s*\(.*\)/, ""))))];
  const shown = done.filter((c) => filter === "All" || c.issuer.replace(/\s*\(.*\)/, "") === filter);

  return (
    <section id="certifications" className="section-y relative bg-bg2/30">
      <Container>
        <SectionHeading eyebrow={cfg.eyebrow} title={cfg.title} description={cfg.description} />

        <Reveal className="mb-8 flex flex-wrap justify-center gap-2">
          {issuers.map((f) => (
            <button key={f} onClick={() => setFilter(f)} aria-pressed={filter === f} className={cn("rounded-full border px-4 py-2 text-sm font-medium transition", filter === f ? "border-accent/60 bg-accent/10 text-accent" : "border-line bg-surface text-muted hover:text-fg")}>
              {f}
            </button>
          ))}
        </Reveal>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((c, i) => <CertCard key={c.id} c={c} i={i} />)}
        </div>

        <div className="mt-16">
          <Reveal>
            <h3 className="mb-6 flex items-center gap-3 font-display text-lg font-semibold text-fg">
              <Clock size={18} className="text-amber-400" /> Currently in progress
              <span className="h-px flex-1 bg-line" />
            </h3>
          </Reveal>
          {progress.length ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{progress.map((c, i) => <CertCard key={c.id} c={c} i={i} />)}</div>
          ) : (
            <EmptyState icon={<Clock size={20} />} title="No certifications in progress right now" text="Upcoming certifications will be listed here, clearly separated from completed ones." />
          )}
        </div>
      </Container>
    </section>
  );
}
