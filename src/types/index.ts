/** Shared content types used by the public site, the admin panel and (by shape) the API. */

export type Status = "draft" | "published" | "archived";

export interface Item {
  id: string;
  status: Status;
}

export interface Profile {
  name: string;
  headline: string;
  intro: string;
  location: string;
  email: string;
  photo: string;
}

export interface Hero {
  enabled: boolean;
  badge: string;
  headline: string;
  description: string;
  rotating: string[];
  backgroundImage: string;
  photo: string;
}

export interface HeroButton extends Item {
  label: string;
  href: string;
  variant: "primary" | "secondary" | "ghost";
}

export interface About {
  paragraphs: string[];
  philosophy: string;
  goals: string;
  image: string;
}

export interface AboutCard extends Item {
  title: string;
  body: string;
  icon: string;
}

export interface SkillCategory extends Item {
  name: string;
}

export interface Skill extends Item {
  name: string;
  category: string;
  icon: string;
}

export interface Certification extends Item {
  name: string;
  issuer: string;
  state: "completed" | "in-progress";
  issueDate: string;
  credentialId: string;
  url: string;
  tech: string[];
  icon: string;
  image: string;
  file: string;
  description: string;
}

export type ProjectState = "concept" | "in-progress" | "completed";

export interface Project extends Item {
  title: string;
  category: string;
  projectState: ProjectState;
  summary: string;
  thumbnail: string;
  screenshots: GalleryImage[];
  tech: string[];
  github: string;
  demo: string;
  features: string[];
  architecture: string;
  learned: string;
  featured: boolean;
}

export type ExperienceType =
  | "internship"
  | "employment"
  | "education"
  | "training"
  | "project"
  | "milestone";

export interface Experience extends Item {
  type: ExperienceType;
  title: string;
  organization: string;
  location: string;
  period: string;
  description: string;
  document: string;
}

export interface Service extends Item {
  title: string;
  description: string;
  icon: string;
}

export interface GalleryImage {
  id: string;
  url: string;
  caption: string;
  alt: string;
}

export interface EventItem extends Item {
  slug: string;
  title: string;
  description: string;
  date: string;
  location: string;
  category: string;
  cover: string;
  images: GalleryImage[];
  poster: string;
  certificate: string;
  showOnHome: boolean;
}

export interface Social extends Item {
  label: string;
  url: string;
  icon: string;
}

export type SectionId =
  | "home"
  | "about"
  | "skills"
  | "services"
  | "certifications"
  | "projects"
  | "experience"
  | "events"
  | "github"
  | "resume"
  | "contact";

export interface SectionConfig {
  id: SectionId;
  enabled: boolean;
  eyebrow: string;
  title: string;
  description: string;
}

export interface NavItem {
  id: string;
  label: string;
  href: string;
  enabled: boolean;
}

export interface Footer {
  description: string;
  copyright: string;
  email: string;
  location: string;
  showSocials: boolean;
}

export interface Appearance {
  theme: "dark" | "light";
  accent: string;
  accent2: string;
  bgDark: string;
  fontDisplay: "space" | "inter" | "jakarta" | "system";
  fontSize: "sm" | "md" | "lg";
  radius: "sm" | "md" | "lg" | "xl";
  cardStyle: "glass" | "solid" | "outline";
  buttonStyle: "pill" | "rounded" | "square";
  spacing: "compact" | "comfortable" | "spacious";
  animations: boolean;
  intensity: "subtle" | "normal" | "rich";
  parallax: boolean;
}

export interface ResumeSettings {
  url: string;
  updatedAt: string;
  showDownload: boolean;
  showPreview: boolean;
}

export interface SeoSettings {
  title: string;
  description: string;
  keywords: string;
  ogImage: string;
  siteUrl: string;
}

export interface MediaAsset {
  id: string;
  url: string;
  publicId: string;
  title: string;
  kind: "image" | "document";
  format: string;
  bytes: number;
  width: number;
  height: number;
  createdAt: string;
}

export interface Content {
  profile: Profile;
  hero: Hero;
  heroButtons: HeroButton[];
  about: About;
  aboutCards: AboutCard[];
  skillCategories: SkillCategory[];
  skills: Skill[];
  certifications: Certification[];
  projects: Project[];
  experiences: Experience[];
  services: Service[];
  events: EventItem[];
  socials: Social[];
  sections: SectionConfig[];
  navItems: NavItem[];
  footer: Footer;
  appearance: Appearance;
  resume: ResumeSettings;
  seo: SeoSettings;
  media: MediaAsset[];
}

export type ContentKey = keyof Content;

export interface ContactMessage {
  id: number;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: "unread" | "read" | "archived";
  created_at: string;
}
