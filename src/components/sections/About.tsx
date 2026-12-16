import { Quote } from "lucide-react";
import { Container, Reveal, SectionHeading } from "@/components/ui/primitives";
import { LucideByName } from "@/lib/icons";
import { useContent } from "@/lib/content";
import { useSection } from "@/hooks/useSection";
import { thumb } from "@/lib/utils";

export function About() {
  const { content } = useContent();
  const cfg = useSection("about");
  const { about, aboutCards, experiences } = content;
  const timeline = experiences.filter((e) => ["education", "training", "milestone"].includes(e.type));

  return (
    <section id="about" className="section-y relative">
      <Container>
        <SectionHeading eyebrow={cfg.eyebrow} title={cfg.title} description={cfg.description} />

        <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <Reveal className="space-y-5 text-base leading-relaxed text-muted sm:text-[1.05rem]">
            {about.image && (
              <img src={thumb(about.image, 900)} alt="About me" loading="lazy" className="mb-2 aspect-[16/9] w-full rounded-[var(--r)] border border-line object-cover" />
            )}
            {about.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
            <div className="grid gap-4 pt-2 sm:grid-cols-2">
              {about.philosophy && (
                <div className="card p-5">
                  <Quote size={18} className="mb-2 text-accent" />
                  <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-fg">Learning philosophy</p>
                  <p className="text-sm">{about.philosophy}</p>
                </div>
              )}
              {about.goals && (
                <div className="card p-5">
                  <LucideByName name="target" size={18} className="mb-2 text-accent2" />
                  <p className="mb-1 text-xs font-semibold uppercase tracking-widest text-fg">Career goals</p>
                  <p className="text-sm">{about.goals}</p>
                </div>
              )}
            </div>
          </Reveal>

          {/* timeline */}
          <Reveal delay={0.1}>
            <h3 className="mb-6 font-display text-lg font-semibold text-fg">Education & technical development</h3>
            {timeline.length === 0 ? (
              <p className="text-sm text-muted">Timeline entries will appear here.</p>
            ) : (
              <ol className="relative space-y-6 border-l border-line pl-7">
                {timeline.map((t) => (
                  <li key={t.id} className="relative">
                    <span className="absolute -left-[34px] top-1.5 grid h-3.5 w-3.5 place-items-center rounded-full border-2 border-accent bg-bg">
                      <span className="h-1 w-1 rounded-full bg-accent" />
                    </span>
                    <p className="text-[11px] font-semibold uppercase tracking-widest text-accent">
                      {t.type === "milestone" ? "Milestone" : t.type === "training" ? "Training" : "Education"}
                      {t.period && <span className="text-muted"> · {t.period}</span>}
                    </p>
                    <p className="mt-1 font-display text-base font-semibold text-fg">{t.title}</p>
                    {t.organization && <p className="text-sm text-muted">{t.organization}</p>}
                  </li>
                ))}
              </ol>
            )}
          </Reveal>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {aboutCards.map((c, i) => (
            <Reveal key={c.id} delay={i * 0.06} className="card card-hover group p-6">
              <div className="mb-4 grid h-11 w-11 place-items-center rounded-xl bg-accent/10 text-accent transition group-hover:scale-110 group-hover:bg-accent/20">
                <LucideByName name={c.icon} size={20} />
              </div>
              <h3 className="font-display text-base font-semibold text-fg">{c.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{c.body}</p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
