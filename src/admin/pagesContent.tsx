/* eslint-disable @typescript-eslint/no-explicit-any */
import { PageHeader } from "./ui";
import { CollectionManager, ObjectEditor, type Field } from "./forms";
import { EVENT_CATEGORIES, PROJECT_CATEGORIES } from "@/data/defaultContent";
import { lucideNames, socialIconNames } from "@/lib/icons";
import { slugify, uid } from "@/lib/utils";
import { EventCard } from "@/components/sections/Events";
import { ProjectDetail } from "@/components/sections/Projects";
import { CertCard } from "@/components/sections/Certifications";
import { thumb } from "@/lib/utils";
import { Tag } from "@/components/ui/primitives";

/* ---------------- Profile ---------------- */
export function ProfilePage() {
  const fields: Field[] = [
    { key: "name", label: "Full name", type: "text", half: true },
    { key: "location", label: "Location", type: "text", half: true },
    { key: "headline", label: "Professional headline", type: "text", help: "Short line describing your focus areas." },
    { key: "intro", label: "Introduction", type: "textarea", rows: 3 },
    { key: "email", label: "Public email", type: "text", half: true, help: "Shown in the contact section & footer. Leave empty to hide." },
    { key: "photo", label: "Profile photograph", type: "image", folder: "profile" },
  ];
  return (
    <>
      <PageHeader title="Profile Management" description="Your name, headline, photo and contact details used across the site. Social links are managed under “Social Links”." />
      <ObjectEditor k="profile" title="Profile" fields={fields} />
    </>
  );
}

/* ---------------- Hero ---------------- */
export function HeroPage() {
  const fields: Field[] = [
    { key: "enabled", label: "Show hero section", type: "toggle" },
    { key: "badge", label: "Badge text", type: "text", help: "Small pill above the headline." },
    { key: "headline", label: "Main heading", type: "text", help: "The last two words get the gradient highlight." },
    { key: "description", label: "Description", type: "textarea", rows: 4 },
    { key: "rotating", label: "Animated text (one per line)", type: "lines", rows: 6 },
    { key: "photo", label: "Hero profile image", type: "image", folder: "hero", half: true, help: "Falls back to the profile photograph, then to the logo." },
    { key: "backgroundImage", label: "Background image", type: "image", folder: "hero", half: true },
  ];
  const buttons: Field[] = [
    { key: "label", label: "Button label", type: "text", required: true, half: true },
    { key: "href", label: "Link", type: "text", required: true, half: true, help: "#projects, #contact, https://…" },
    { key: "variant", label: "Style", type: "select", options: ["primary", "secondary", "ghost"], half: true },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="Hero Section" description="The first screen visitors see." />
      <ObjectEditor k="hero" title="Hero content" fields={fields} />
      <CollectionManager embedded k="heroButtons" title="Hero buttons" singular="button" fields={buttons} titleKey="label" subtitleKey="href" make={() => ({ id: uid("hb"), status: "published", label: "", href: "#", variant: "secondary" })} />
    </div>
  );
}

/* ---------------- About ---------------- */
export function AboutPage() {
  const fields: Field[] = [
    { key: "paragraphs", label: "Biography paragraphs (one paragraph per line)", type: "lines", rows: 10, help: "Add or remove lines to add or remove paragraphs." },
    { key: "philosophy", label: "Learning philosophy", type: "textarea", rows: 2 },
    { key: "goals", label: "Career goals", type: "textarea", rows: 2 },
    { key: "image", label: "Supporting image", type: "image", folder: "about" },
  ];
  const cards: Field[] = [
    { key: "title", label: "Title", type: "text", required: true, half: true },
    { key: "icon", label: "Icon", type: "select", options: lucideNames, half: true },
    { key: "body", label: "Text", type: "textarea", rows: 3 },
  ];
  return (
    <div className="space-y-6">
      <PageHeader title="About Me" description="Biography and info cards. Timeline entries come from Experience & Education (education, training and milestones)." />
      <ObjectEditor k="about" title="Biography" fields={fields} />
      <CollectionManager embedded k="aboutCards" title="Info cards" singular="card" fields={cards} titleKey="title" subtitleKey="body" make={() => ({ id: uid("ac"), status: "published", title: "", body: "", icon: "sparkles" })} />
    </div>
  );
}

/* ---------------- Skills ---------------- */
export function SkillsPage() {
  const catFields: Field[] = [{ key: "name", label: "Category name", type: "text", required: true }];
  const skillFields: Field[] = [
    { key: "name", label: "Technology name", type: "text", required: true, half: true },
    { key: "category", label: "Category", type: "select", optionsFrom: (c) => c.skillCategories.map((x) => ({ value: x.id, label: x.name })), half: true },
    { key: "icon", label: "Logo / icon", type: "techicon", help: "Pick a bundled brand logo (real colours), a lucide icon, or upload your own." },
  ];
  return (
    <div className="space-y-10">
      <PageHeader title="Skills Management" description="Create categories, add technologies with logos, and reorder skill cards." />
      <CollectionManager embedded k="skillCategories" title="Skill categories" singular="category" fields={catFields} titleKey="name" make={() => ({ id: uid("cat"), status: "published", name: "" })} />
      <CollectionManager
        embedded k="skills" title="Technologies" singular="technology" fields={skillFields} titleKey="name" subtitleKey="category" iconKey="icon"
        filterKey="category" filterLabel="All categories" filterOptions={(c) => c.skillCategories.map((x) => ({ value: x.id, label: x.name }))}
        make={() => ({ id: uid("s"), status: "published", name: "", category: "cloud", icon: "" })}
      />
    </div>
  );
}

/* ---------------- Services ---------------- */
export function ServicesPage() {
  const fields: Field[] = [
    { key: "title", label: "Title", type: "text", required: true, half: true },
    { key: "icon", label: "Icon", type: "select", options: lucideNames, half: true },
    { key: "description", label: "Description", type: "textarea", rows: 3 },
  ];
  return <CollectionManager k="services" title="Services" singular="service" description="Areas you can work in. Keep descriptions realistic." fields={fields} titleKey="title" subtitleKey="description" make={() => ({ id: uid("sv"), status: "published", title: "", description: "", icon: "code" })} />;
}

/* ---------------- Certifications ---------------- */
export function CertificationsPage() {
  const fields: Field[] = [
    { key: "name", label: "Certification name", type: "text", required: true },
    { key: "issuer", label: "Issuing organisation", type: "text", required: true, half: true },
    { key: "state", label: "Progress", type: "select", options: [{ value: "completed", label: "Completed" }, { value: "in-progress", label: "In progress" }], half: true },
    { key: "issueDate", label: "Issue date", type: "date", half: true, help: "Leave empty if unverified." },
    { key: "credentialId", label: "Credential ID", type: "text", half: true },
    { key: "url", label: "Verification link", type: "url" },
    { key: "tech", label: "Relevant technologies", type: "tags" },
    { key: "icon", label: "Issuer logo", type: "techicon", help: "e.g. aws, oracle, cisco — or upload." },
    { key: "image", label: "Badge image (optional)", type: "image", folder: "certifications", half: true },
    { key: "file", label: "Certificate (PDF or image)", type: "file", folder: "certifications", half: true },
    { key: "description", label: "Description", type: "textarea", rows: 3 },
  ];
  return (
    <CollectionManager
      k="certifications" title="Certifications" singular="certification" description="Mark certifications as completed or in progress. Only verified credentials should be published."
      fields={fields} titleKey="name" subtitleKey="issuer" iconKey="icon" filterKey="state" filterLabel="All progress" filterOptions={() => [{ value: "completed", label: "Completed" }, { value: "in-progress", label: "In progress" }]}
      make={() => ({ id: uid("c"), status: "draft", name: "", issuer: "", state: "completed", issueDate: "", credentialId: "", url: "", tech: [], icon: "", image: "", file: "", description: "" })}
      preview={(it) => <div className="max-w-md"><CertCard c={it as any} i={0} /></div>}
      badges={(it) => <Tag>{it.state === "completed" ? "Completed" : "In progress"}</Tag>}
    />
  );
}

/* ---------------- Projects ---------------- */
export function ProjectsPage() {
  const fields: Field[] = [
    { key: "title", label: "Project name", type: "text", required: true },
    { key: "category", label: "Category", type: "select", options: PROJECT_CATEGORIES, half: true },
    { key: "projectState", label: "Project state", type: "select", options: [{ value: "concept", label: "Concept / planned" }, { value: "in-progress", label: "In progress" }, { value: "completed", label: "Completed" }], half: true, help: "Be honest — concepts are labelled as such publicly." },
    { key: "summary", label: "Description", type: "textarea", rows: 3 },
    { key: "thumbnail", label: "Thumbnail", type: "image", folder: "projects" },
    { key: "screenshots", label: "Screenshots", type: "gallery", folder: "projects" },
    { key: "tech", label: "Technology tags", type: "tags" },
    { key: "github", label: "GitHub repository", type: "url", half: true, help: "Leave empty until a real repository exists." },
    { key: "demo", label: "Live demo", type: "url", half: true },
    { key: "features", label: "Key features (one per line)", type: "lines", rows: 4 },
    { key: "architecture", label: "Architecture overview", type: "textarea", rows: 3 },
    { key: "learned", label: "What I learned / learning goals", type: "textarea", rows: 3 },
    { key: "featured", label: "Feature on homepage", type: "toggle", help: "Featured projects are listed first." },
  ];
  return (
    <CollectionManager
      k="projects" title="Projects" singular="project" description="Add, edit, reorder and publish projects."
      fields={fields} titleKey="title" subtitleKey="category" imageKey="thumbnail" filterKey="category" filterLabel="All categories" filterOptions={() => PROJECT_CATEGORIES.map((c) => ({ value: c, label: c }))}
      make={() => ({ id: uid("p"), status: "draft", title: "", category: PROJECT_CATEGORIES[0], projectState: "concept", summary: "", thumbnail: "", screenshots: [], tech: [], github: "", demo: "", features: [], architecture: "", learned: "", featured: false })}
      preview={(it) => <ProjectDetail p={it as any} />}
      badges={(it) => <>{it.featured && <Tag className="!text-accent">Featured</Tag>}<Tag>{it.projectState}</Tag></>}
    />
  );
}

/* ---------------- Experience ---------------- */
export function ExperiencePage() {
  const fields: Field[] = [
    { key: "type", label: "Type", type: "select", options: [
      { value: "internship", label: "Internship" }, { value: "employment", label: "Employment" }, { value: "education", label: "Education" },
      { value: "training", label: "Technical training" }, { value: "milestone", label: "Certification / milestone" }, { value: "project", label: "Personal project / lab" },
    ] },
    { key: "title", label: "Title", type: "text", required: true },
    { key: "organization", label: "Organisation / institution", type: "text", half: true },
    { key: "location", label: "Location", type: "text", half: true },
    { key: "period", label: "Period", type: "text", placeholder: "e.g. 2023 – Present", help: "Free text — leave empty if unverified." },
    { key: "description", label: "Description", type: "textarea", rows: 3 },
    { key: "document", label: "Supporting document", type: "file", folder: "documents" },
  ];
  return (
    <CollectionManager
      k="experiences" title="Experience & Education" singular="entry" description="Internships, employment, education, training and milestones are shown in separate groups. Personal projects are never presented as employment."
      fields={fields} titleKey="title" subtitleKey="organization" filterKey="type" filterLabel="All types"
      filterOptions={() => ["internship", "employment", "education", "training", "milestone", "project"].map((t) => ({ value: t, label: t }))}
      make={() => ({ id: uid("x"), status: "draft", type: "internship", title: "", organization: "", location: "", period: "", description: "", document: "" })}
      badges={(it) => <Tag className="capitalize">{it.type}</Tag>}
    />
  );
}

/* ---------------- Events ---------------- */
export function EventsAdminPage() {
  const fields: Field[] = [
    { key: "title", label: "Event title", type: "text", required: true },
    { key: "category", label: "Category", type: "select", options: EVENT_CATEGORIES, half: true },
    { key: "date", label: "Event date", type: "date", half: true },
    { key: "location", label: "Location", type: "text", half: true },
    { key: "slug", label: "URL slug", type: "text", half: true, help: "Auto-generated from the title if left empty." },
    { key: "description", label: "Description", type: "textarea", rows: 5 },
    { key: "images", label: "Photographs", type: "gallery", folder: "events", coverKey: "cover" },
    { key: "cover", label: "Cover photograph (optional override)", type: "image", folder: "events" },
    { key: "poster", label: "Event poster", type: "image", folder: "events", half: true },
    { key: "certificate", label: "Certificate (PDF or image)", type: "file", folder: "events", half: true },
    { key: "showOnHome", label: "Show on homepage", type: "toggle", help: "Choose which events appear in the homepage gallery." },
  ];
  return (
    <CollectionManager
      k="events" title="Events & Memories" singular="event" addToTop
      description="Create events, upload photographs (multiple, drag & drop), then publish. Published events appear on the public site automatically."
      fields={fields} titleKey="title" subtitleKey="category" imageKey="cover" filterKey="category" filterLabel="All categories" filterOptions={() => EVENT_CATEGORIES.map((c) => ({ value: c, label: c }))}
      make={() => ({ id: uid("ev"), status: "draft", slug: "", title: "", description: "", date: new Date().toISOString().slice(0, 10), location: "", category: EVENT_CATEGORIES[0], cover: "", images: [], poster: "", certificate: "", showOnHome: false })}
      prepare={(it, all) => {
        const base = slugify(it.slug || it.title) || "event";
        let s = base, n = 2;
        while (all.some((x) => x.id !== it.id && x.slug === s)) s = `${base}-${n++}`;
        return { ...it, slug: s };
      }}
      preview={(it) => (
        <div className="space-y-5">
          <div className="max-w-sm"><EventCard e={it as any} /></div>
          {it.images?.length > 0 && <div className="grid grid-cols-3 gap-2">{it.images.map((im: any) => <img key={im.id} src={thumb(im.url, 300)} alt={im.alt} className="aspect-square w-full rounded-lg object-cover" loading="lazy" />)}</div>}
        </div>
      )}
      badges={(it) => <><Tag>{it.images?.length ?? 0} photos</Tag>{it.showOnHome && <Tag className="!text-accent">Homepage</Tag>}</>}
    />
  );
}

/* ---------------- Social links ---------------- */
export function SocialPage() {
  const fields: Field[] = [
    { key: "label", label: "Label", type: "text", required: true, half: true },
    { key: "icon", label: "Icon", type: "select", options: socialIconNames, half: true },
    { key: "url", label: "URL", type: "url", help: "Items without a URL are hidden even when published." },
  ];
  return <CollectionManager k="socials" title="Social Links" singular="link" description="Used in the hero, contact section and footer." fields={fields} titleKey="label" subtitleKey="url" make={() => ({ id: uid("so"), status: "published", label: "", url: "", icon: "github" })} />;
}

/* ---------------- SEO ---------------- */
export function SeoPage() {
  const fields: Field[] = [
    { key: "title", label: "Page title", type: "text", help: "50–60 characters is ideal." },
    { key: "description", label: "Meta description", type: "textarea", rows: 3, help: "Up to ~160 characters." },
    { key: "keywords", label: "Keywords", type: "text" },
    { key: "siteUrl", label: "Canonical site URL", type: "url", placeholder: "https://your-domain.com", help: "Used for canonical links, Open Graph and the sitemap." },
    { key: "ogImage", label: "Social share image (Open Graph)", type: "image", folder: "seo", help: "Recommended 1200×630." },
  ];
  return (
    <>
      <PageHeader title="SEO Settings" description="Metadata for search engines and social sharing. Person & WebSite schema, robots.txt and the sitemap are generated automatically." />
      <ObjectEditor k="seo" title="Search & sharing" fields={fields} />
    </>
  );
}
