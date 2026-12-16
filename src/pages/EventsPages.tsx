import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, Calendar, Camera, FileText, ImageIcon, MapPin, Search } from "lucide-react";
import { Container, EmptyState, Reveal } from "@/components/ui/primitives";
import { Lightbox } from "@/components/ui/Lightbox";
import { CategoryFilter, EventCard, eventCover } from "@/components/sections/Events";
import { useContent } from "@/lib/content";
import { useSEO } from "@/hooks/useSEO";
import { fmtDate, safeUrl, thumb } from "@/lib/utils";
import NotFound from "./NotFound";

const PAGE = 9;

export function EventsIndex() {
  const { content } = useContent();
  const [cat, setCat] = useState("All");
  const [q, setQ] = useState("");
  const [shown, setShown] = useState(PAGE);
  useSEO({ title: "Events, Experiences & Memories — Yashwant Kumar Mahto", description: "Photos and memories from conferences, workshops, hackathons and events.", url: `${content.seo.siteUrl.replace(/\/$/, "")}/events` });
  useEffect(() => window.scrollTo(0, 0), []);

  const sorted = useMemo(() => [...content.events].sort((a, b) => (b.date || "").localeCompare(a.date || "")), [content.events]);
  const cats = ["All", ...Array.from(new Set(sorted.map((e) => e.category)))];
  const list = sorted.filter((e) => (cat === "All" || e.category === cat) && (!q || `${e.title} ${e.location} ${e.description}`.toLowerCase().includes(q.toLowerCase())));

  return (
    <Container className="pb-20 pt-32">
      <Link to="/" className="mb-6 inline-flex items-center gap-2 text-sm text-muted hover:text-accent"><ArrowLeft size={15} /> Back to portfolio</Link>
      <h1 className="font-display text-3xl font-bold tracking-tight text-fg sm:text-4xl">Events, Experiences & <span className="grad-text">Memories</span></h1>
      <p className="mt-3 max-w-2xl text-muted">Moments from conferences, workshops, hackathons and more along my educational and professional journey.</p>
      <div className="relative my-8 max-w-sm">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input className="input !pl-10" placeholder="Search events…" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} aria-label="Search events" />
      </div>
      {content.events.length > 0 && <CategoryFilter cats={cats} value={cat} onChange={(c) => { setCat(c); setShown(PAGE); }} />}
      {content.events.length === 0 ? (
        <EmptyState icon={<Camera size={20} />} title="No events published yet" text="Photos and event stories will appear here after they are published from the admin dashboard." />
      ) : list.length === 0 ? (
        <EmptyState icon={<Search size={20} />} title="No events match your filters" />
      ) : (
        <>
          <div className="masonry">{list.slice(0, shown).map((e, i) => <EventCard key={e.id} e={e} i={i} />)}</div>
          {shown < list.length && <div className="mt-10 text-center"><button className="btn btn-secondary" onClick={() => setShown((s) => s + PAGE)}>Load more ({list.length - shown} remaining)</button></div>}
        </>
      )}
    </Container>
  );
}

export function EventDetail() {
  const { slug } = useParams();
  const { content } = useContent();
  const ev = content.events.find((e) => e.slug === slug);
  const [lb, setLb] = useState<number | null>(null);
  const [shown, setShown] = useState(12);
  useSEO({
    title: ev ? `${ev.title} — Yashwant Kumar Mahto` : "Event not found",
    description: ev?.description?.slice(0, 160) || "Event details",
    url: ev ? `${content.seo.siteUrl.replace(/\/$/, "")}/events/${ev.slug}` : undefined,
    image: ev ? eventCover(ev) || undefined : undefined,
  });
  useEffect(() => window.scrollTo(0, 0), [slug]);

  if (!ev) return <NotFound title="Event not found" text="This event doesn't exist or hasn't been published." />;
  const cover = eventCover(ev);
  const related = content.events.filter((e) => e.id !== ev.id && e.category === ev.category).slice(0, 3);

  return (
    <article className="pb-20">
      <div className="relative h-[46svh] min-h-[320px] w-full overflow-hidden">
        {cover ? <img src={thumb(cover, 1800)} alt={ev.title} className="h-full w-full object-cover" /> : <div className="h-full w-full bg-gradient-to-br from-accent/20 to-accent2/20" />}
        <div className="absolute inset-0 bg-gradient-to-t from-bg via-bg/60 to-bg/20" />
        <Container className="absolute inset-x-0 bottom-0 pb-8">
          <Link to="/events" className="mb-4 inline-flex items-center gap-2 text-sm text-fg/80 hover:text-accent"><ArrowLeft size={15} /> All events</Link>
          <p className="text-xs font-semibold uppercase tracking-widest text-accent">{ev.category}</p>
          <h1 className="mt-2 max-w-3xl font-display text-3xl font-bold leading-tight tracking-tight text-fg sm:text-5xl">{ev.title}</h1>
          <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
            {ev.date && <span className="flex items-center gap-2"><Calendar size={15} className="text-accent" />{fmtDate(ev.date, { year: "numeric", month: "long", day: "numeric" })}</span>}
            {ev.location && <span className="flex items-center gap-2"><MapPin size={15} className="text-accent" />{ev.location}</span>}
            <span className="flex items-center gap-2"><Camera size={15} className="text-accent" />{ev.images.length} photos</span>
          </div>
        </Container>
      </div>

      <Container className="pt-10">
        {ev.description && <p className="max-w-3xl whitespace-pre-line text-base leading-relaxed text-muted sm:text-lg">{ev.description}</p>}
        {(ev.poster || ev.certificate) && (
          <div className="mt-6 flex flex-wrap gap-3">
            {ev.poster && <a className="btn btn-secondary btn-sm" href={safeUrl(ev.poster)} target="_blank" rel="noopener noreferrer"><ImageIcon size={14} /> Event poster</a>}
            {ev.certificate && <a className="btn btn-secondary btn-sm" href={safeUrl(ev.certificate)} target="_blank" rel="noopener noreferrer"><FileText size={14} /> Certificate</a>}
          </div>
        )}

        <h2 className="mb-5 mt-12 font-display text-xl font-semibold text-fg">Photo gallery</h2>
        {ev.images.length === 0 ? <EmptyState icon={<Camera size={20} />} title="No photos added yet" /> : (
          <>
            <div className="masonry">
              {ev.images.slice(0, shown).map((im, i) => (
                <Reveal key={im.id}>
                  <button onClick={() => setLb(i)} className="group relative block w-full overflow-hidden rounded-[var(--r)] border border-line" aria-label={`Open photo ${i + 1}`}>
                    <img src={thumb(im.url, 700)} alt={im.alt || im.caption || ev.title} loading="lazy" decoding="async" className="w-full transition duration-500 group-hover:scale-[1.04]" />
                    {im.caption && <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent p-3 text-left text-xs text-white opacity-0 transition group-hover:opacity-100">{im.caption}</span>}
                  </button>
                </Reveal>
              ))}
            </div>
            {shown < ev.images.length && <div className="mt-8 text-center"><button className="btn btn-secondary" onClick={() => setShown((s) => s + 12)}>Load more photos</button></div>}
            <Lightbox images={ev.images} index={lb} onClose={() => setLb(null)} onChange={setLb} />
          </>
        )}

        {related.length > 0 && (
          <>
            <h2 className="mb-5 mt-16 font-display text-xl font-semibold text-fg">Related events</h2>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{related.map((e, i) => <EventCard key={e.id} e={e} i={i} />)}</div>
          </>
        )}
      </Container>
    </article>
  );
}
