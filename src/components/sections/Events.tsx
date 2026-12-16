import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Calendar, Camera, ImageIcon, MapPin } from "lucide-react";
import { Container, EmptyState, Reveal, SectionHeading } from "@/components/ui/primitives";
import { useContent } from "@/lib/content";
import { useSection } from "@/hooks/useSection";
import { fmtDate, thumb } from "@/lib/utils";
import { cn } from "@/utils/cn";
import type { EventItem } from "@/types";

export function eventCover(e: EventItem): string {
  return e.cover || e.images[0]?.url || e.poster || "";
}

export function EventCard({ e, i = 0 }: { e: EventItem; i?: number }) {
  const cover = eventCover(e);
  return (
    <Reveal delay={(i % 3) * 0.06}>
      <Link to={`/events/${e.slug}`} className="card card-hover group block overflow-hidden" aria-label={`Open event: ${e.title}`}>
        <div className="relative overflow-hidden bg-gradient-to-br from-accent/15 to-accent2/15">
          {cover ? (
            <img src={thumb(cover, 800)} alt={e.images[0]?.alt || e.title} loading="lazy" decoding="async" className="w-full object-cover transition duration-700 group-hover:scale-105" style={{ aspectRatio: i % 3 === 1 ? "4/5" : "4/3" }} />
          ) : (
            <div className="grid aspect-[4/3] place-items-center text-accent/60"><ImageIcon size={36} /></div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/0 to-transparent opacity-80" aria-hidden />
          <span className="absolute left-3 top-3 rounded-full bg-bg/70 px-2.5 py-1 text-[11px] font-semibold text-accent backdrop-blur">{e.category}</span>
          {e.images.length > 0 && <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-bg/70 px-2.5 py-1 text-[11px] font-medium text-fg backdrop-blur"><Camera size={11} />{e.images.length}</span>}
        </div>
        <div className="p-5">
          <h3 className="font-display text-base font-semibold leading-snug text-fg">{e.title}</h3>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted">
            {e.date && <span className="flex items-center gap-1.5"><Calendar size={12} />{fmtDate(e.date)}</span>}
            {e.location && <span className="flex items-center gap-1.5"><MapPin size={12} />{e.location}</span>}
          </div>
        </div>
      </Link>
    </Reveal>
  );
}

export function CategoryFilter({ cats, value, onChange }: { cats: string[]; value: string; onChange: (c: string) => void }) {
  return (
    <div className="mb-8 flex flex-wrap justify-center gap-2">
      {cats.map((c) => (
        <button key={c} onClick={() => onChange(c)} aria-pressed={value === c} className={cn("rounded-full border px-3.5 py-1.5 text-sm font-medium transition", value === c ? "border-accent/60 bg-accent/10 text-accent" : "border-line bg-surface text-muted hover:text-fg")}>{c}</button>
      ))}
    </div>
  );
}

/** Homepage preview: events flagged "show on homepage" (falls back to latest). Hidden when no events are published. */
export function Events() {
  const { content } = useContent();
  const cfg = useSection("events");
  const [cat, setCat] = useState("All");
  const all = content.events;
  const home = useMemo(() => {
    const flagged = all.filter((e) => e.showOnHome);
    return (flagged.length ? flagged : all).slice(0, 9);
  }, [all]);
  if (all.length === 0) return null;
  const cats = ["All", ...Array.from(new Set(home.map((e) => e.category)))];
  const list = home.filter((e) => cat === "All" || e.category === cat);

  return (
    <section id="events" className="section-y relative">
      <Container>
        <SectionHeading eyebrow={cfg.eyebrow} title={cfg.title} description={cfg.description} />
        {cats.length > 2 && <CategoryFilter cats={cats} value={cat} onChange={setCat} />}
        {list.length ? <div className="masonry">{list.map((e, i) => <EventCard key={e.id} e={e} i={i} />)}</div> : <EmptyState icon={<Camera size={20} />} title="No events in this category" />}
        <div className="mt-10 text-center">
          <Link to="/events" className="btn btn-secondary">View all events <ArrowRight size={16} /></Link>
        </div>
      </Container>
    </section>
  );
}
