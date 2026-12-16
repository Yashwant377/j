import { Mail, MapPin } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Container } from "@/components/ui/primitives";
import { SocialIcon } from "@/lib/icons";
import { useContent } from "@/lib/content";
import { safeUrl } from "@/lib/utils";
import { Link } from "react-router-dom";

export function Footer() {
  const { content } = useContent();
  const f = content.footer;
  const socials = content.socials.filter((s) => s.url);
  const email = f.email || content.profile.email;
  return (
    <footer className="relative border-t border-line bg-bg2/40">
      <Container className="grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <Logo size={38} />
            <span className="font-display text-lg font-semibold text-fg">{content.profile.name}</span>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">{f.description}</p>
          {f.showSocials && socials.length > 0 && (
            <div className="mt-5 flex gap-2">
              {socials.map((s) => (
                <a key={s.id} href={safeUrl(s.url)} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-muted transition hover:border-accent/50 hover:text-accent">
                  <SocialIcon name={s.icon} />
                </a>
              ))}
            </div>
          )}
        </div>
        <div>
          <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-fg">Explore</h3>
          <ul className="space-y-2.5 text-sm text-muted">
            {content.navItems.filter((n) => n.enabled).map((n) => (
              <li key={n.id}>
                <a href={`/${n.href}`} className="transition hover:text-accent">{n.label}</a>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className="mb-4 text-xs font-semibold uppercase tracking-widest text-fg">Contact</h3>
          <ul className="space-y-3 text-sm text-muted">
            {email && (
              <li className="flex items-center gap-2"><Mail size={15} className="text-accent" /><a href={`mailto:${email}`} className="hover:text-accent">{email}</a></li>
            )}
            {f.location && <li className="flex items-center gap-2"><MapPin size={15} className="text-accent" />{f.location}</li>}
            <li><a href="/#contact" className="text-accent hover:underline">Send a message →</a></li>
          </ul>
        </div>
      </Container>
      <div className="border-t border-line">
        <Container className="flex flex-col items-center justify-between gap-2 py-5 text-xs text-muted sm:flex-row">
          <p>© {new Date().getFullYear()} {f.copyright}</p>
          <p className="flex items-center gap-4">
            <span>Built with React · Neon · Vercel</span>
            <Link to="/admin/login" className="hover:text-accent">Admin</Link>
          </p>
        </Container>
      </div>
    </footer>
  );
}
