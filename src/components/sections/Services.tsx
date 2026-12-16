import { Container, Reveal, SectionHeading } from "@/components/ui/primitives";
import { LucideByName } from "@/lib/icons";
import { useContent } from "@/lib/content";
import { useSection } from "@/hooks/useSection";

export function Services() {
  const { content } = useContent();
  const cfg = useSection("services");
  return (
    <section id="services" className="section-y">
      <Container>
        <SectionHeading eyebrow={cfg.eyebrow} title={cfg.title} description={cfg.description} />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {content.services.map((s, i) => (
            <Reveal key={s.id} delay={(i % 3) * 0.07} className="card card-hover group relative overflow-hidden p-6">
              <div className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-accent/10 blur-2xl transition-opacity group-hover:opacity-100" aria-hidden />
              <div className="relative mb-4 grid h-11 w-11 place-items-center rounded-xl border border-line bg-bg2 text-accent transition group-hover:border-accent/50">
                <LucideByName name={s.icon} size={20} />
              </div>
              <h3 className="relative font-display text-base font-semibold text-fg">{s.title}</h3>
              <p className="relative mt-2 text-sm leading-relaxed text-muted">{s.description}</p>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
