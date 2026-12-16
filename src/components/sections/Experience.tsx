import { Award, Briefcase, FlaskConical, GraduationCap, Laptop, Wrench } from "lucide-react";
import type { ReactNode } from "react";
import { Container, Reveal, SectionHeading } from "@/components/ui/primitives";
import { useContent } from "@/lib/content";
import { useSection } from "@/hooks/useSection";
import { safeUrl } from "@/lib/utils";
import type { ExperienceType } from "@/types";

const GROUPS: { type: ExperienceType; label: string; icon: ReactNode; note?: string }[] = [
  { type: "internship", label: "Internships", icon: <Laptop size={18} /> },
  { type: "employment", label: "Employment", icon: <Briefcase size={18} /> },
  { type: "education", label: "Education", icon: <GraduationCap size={18} /> },
  { type: "training", label: "Technical Training", icon: <Wrench size={18} /> },
  { type: "milestone", label: "Certifications & Milestones", icon: <Award size={18} /> },
  { type: "project", label: "Personal Projects & Labs", icon: <FlaskConical size={18} />, note: "Self-directed — not professional employment" },
];

export function Experience() {
  const { content } = useContent();
  const cfg = useSection("experience");
  const groups = GROUPS.map((g) => ({ ...g, items: content.experiences.filter((e) => e.type === g.type) })).filter((g) => g.items.length);

  return (
    <section id="experience" className="section-y relative bg-bg2/30">
      <Container>
        <SectionHeading eyebrow={cfg.eyebrow} title={cfg.title} description={cfg.description} />
        <div className="grid gap-5 lg:grid-cols-2">
          {groups.map((g, gi) => (
            <Reveal key={g.type} delay={(gi % 2) * 0.08} className="card p-6">
              <div className="mb-5 flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-accent/10 text-accent">{g.icon}</span>
                <div>
                  <h3 className="font-display text-base font-semibold text-fg">{g.label}</h3>
                  {g.note && <p className="text-xs text-muted">{g.note}</p>}
                </div>
              </div>
              <ol className="relative space-y-5 border-l border-line pl-6">
                {g.items.map((e) => (
                  <li key={e.id} className="relative">
                    <span className="absolute -left-[29px] top-1.5 h-2.5 w-2.5 rounded-full bg-accent ring-4 ring-bg2" />
                    <p className="font-display text-[15px] font-semibold leading-snug text-fg">{e.title}</p>
                    <p className="text-sm text-muted">
                      {[e.organization, e.location].filter(Boolean).join(" · ")}
                      {e.period && <span className="text-accent"> · {e.period}</span>}
                    </p>
                    {e.description && <p className="mt-1.5 text-sm leading-relaxed text-muted">{e.description}</p>}
                    {e.document && <a href={safeUrl(e.document)} target="_blank" rel="noopener noreferrer" className="mt-1.5 inline-block text-xs font-medium text-accent hover:underline">View document →</a>}
                  </li>
                ))}
              </ol>
            </Reveal>
          ))}
        </div>
      </Container>
    </section>
  );
}
