import type { ComponentType } from "react";
import { Hero } from "@/components/sections/Hero";
import { About } from "@/components/sections/About";
import { Skills } from "@/components/sections/Skills";
import { Services } from "@/components/sections/Services";
import { Certifications } from "@/components/sections/Certifications";
import { Projects } from "@/components/sections/Projects";
import { Experience } from "@/components/sections/Experience";
import { Events } from "@/components/sections/Events";
import { GitHub } from "@/components/sections/GitHub";
import { Resume } from "@/components/sections/Resume";
import { Contact } from "@/components/sections/Contact";
import { useContent } from "@/lib/content";
import { useSEO } from "@/hooks/useSEO";
import type { SectionId } from "@/types";

const MAP: Record<SectionId, ComponentType> = {
  home: Hero,
  about: About,
  skills: Skills,
  services: Services,
  certifications: Certifications,
  projects: Projects,
  experience: Experience,
  events: Events,
  github: GitHub,
  resume: Resume,
  contact: Contact,
};

export default function Home() {
  const { content } = useContent();
  const { seo } = content;
  useSEO({ title: seo.title, description: seo.description, keywords: seo.keywords, url: `${seo.siteUrl.replace(/\/$/, "")}/`, image: seo.ogImage || undefined });

  return (
    <>
      {content.sections
        .filter((s) => s.enabled && (s.id !== "home" || content.hero.enabled))
        .map((s) => {
          const C = MAP[s.id];
          return C ? <C key={s.id} /> : null;
        })}
    </>
  );
}
