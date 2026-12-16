import { useEffect, useRef, useState } from "react";
import { motion, useScroll, useTransform } from "framer-motion";
import { ArrowDown, Mail } from "lucide-react";
import { Button, useMotionPrefs } from "@/components/ui/primitives";
import { Logo } from "@/components/ui/Logo";
import { SocialIcon, TechIcon, brandColor } from "@/lib/icons";
import { useContent } from "@/lib/content";
import { safeUrl, thumb } from "@/lib/utils";
import { scrollToId } from "@/hooks/useSection";

function useTypewriter(words: string[], animate: boolean) {
  const [text, setText] = useState(words[0] ?? "");
  useEffect(() => {
    if (!words.length) return;
    if (!animate) {
      let i = 0;
      setText(words[0]);
      const t = setInterval(() => setText(words[++i % words.length]), 2600);
      return () => clearInterval(t);
    }
    let w = 0;
    let c = 0;
    let del = false;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      const word = words[w % words.length];
      c += del ? -1 : 1;
      setText(word.slice(0, c));
      let wait = del ? 35 : 75;
      if (!del && c === word.length) {
        del = true;
        wait = 1700;
      } else if (del && c === 0) {
        del = false;
        w++;
        wait = 350;
      }
      timer = setTimeout(tick, wait);
    };
    timer = setTimeout(tick, 600);
    return () => clearTimeout(timer);
  }, [words.join("|"), animate]); // eslint-disable-line react-hooks/exhaustive-deps
  return text;
}

const floaters = [
  { icon: "aws", name: "AWS", pos: "-left-4 top-10 sm:-left-10", anim: "animate-float", size: 30 },
  { icon: "oracle", name: "Oracle", pos: "-right-2 top-4 sm:-right-8", anim: "animate-float-slow", size: 30 },
  { icon: "docker", name: "Docker", pos: "-left-2 bottom-16 sm:-left-12", anim: "animate-float-slow", size: 30 },
  { icon: "kubernetes", name: "Kubernetes", pos: "-right-3 bottom-24 sm:-right-12", anim: "animate-float", size: 30 },
  { icon: "terraform", name: "Terraform", pos: "left-1/3 -top-4 sm:-top-8", anim: "animate-float", size: 28 },
  { icon: "linux", name: "Linux", pos: "right-1/4 -bottom-4 sm:-bottom-8", anim: "animate-float-slow", size: 28 },
];

export function Hero() {
  const { content } = useContent();
  const { hero, profile, heroButtons, socials } = content;
  const { on, parallax } = useMotionPrefs();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const y1 = useTransform(scrollYProgress, [0, 1], [0, parallax ? 140 : 0]);
  const y2 = useTransform(scrollYProgress, [0, 1], [0, parallax ? -90 : 0]);
  const typed = useTypewriter(hero.rotating, on);

  const words = hero.headline.split(" ");
  const head = words.slice(0, -2).join(" ");
  const tail = words.slice(-2).join(" ");
  const social = socials.filter((s) => s.url && ["github", "linkedin"].includes(s.icon));
  const email = profile.email;

  const fade = (d: number) =>
    on ? { initial: { opacity: 0, y: 24 }, animate: { opacity: 1, y: 0 }, transition: { duration: 0.7, delay: d, ease: [0.22, 1, 0.36, 1] as const } } : {};

  return (
    <section id="home" ref={ref} className="relative flex min-h-[100svh] items-center overflow-hidden pb-20 pt-28 noise">
      {/* background */}
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        {hero.backgroundImage && (
          <img src={thumb(hero.backgroundImage, 1600)} alt="" className="absolute inset-0 h-full w-full object-cover opacity-20" />
        )}
        <div className="bg-grid absolute inset-0 opacity-60" />
        <motion.div style={{ y: y1 }} className="absolute -left-24 top-10 h-[420px] w-[420px] rounded-full bg-accent/20 blur-[110px]" />
        <motion.div style={{ y: y2 }} className="absolute -right-24 top-1/3 h-[460px] w-[460px] rounded-full bg-accent2/20 blur-[120px]" />
        <div className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-bg to-transparent" />
      </div>

      <div className="relative mx-auto grid w-full max-w-6xl items-center gap-14 px-5 sm:px-8 lg:grid-cols-[1.15fr_0.85fr]">
        <div>
          {hero.badge && (
            <motion.div {...fade(0.05)} className="mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3.5 py-1.5 text-xs font-medium text-muted backdrop-blur">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-60" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-accent" />
              </span>
              {hero.badge}
            </motion.div>
          )}
          <motion.h1 {...fade(0.12)} className="font-display text-4xl font-bold leading-[1.08] tracking-tight text-fg sm:text-5xl lg:text-6xl">
            {head} <span className="grad-text">{tail}</span>
          </motion.h1>

          <motion.p {...fade(0.2)} className="mt-5 flex h-8 items-center font-mono text-base text-accent sm:text-lg" aria-live="polite">
            <span className="mr-2 text-muted">{">"}</span>
            <span>{typed}</span>
            <span className="ml-0.5 inline-block h-5 w-[2px] animate-blink bg-accent" />
          </motion.p>

          <motion.p {...fade(0.28)} className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            {hero.description}
          </motion.p>

          <motion.div {...fade(0.36)} className="mt-8 flex flex-wrap items-center gap-3">
            {heroButtons.map((b) => (
              <Button
                key={b.id}
                variant={b.variant}
                href={b.href}
                onClick={(e) => {
                  if (b.href.startsWith("#")) {
                    e.preventDefault();
                    scrollToId(b.href.slice(1));
                  }
                }}
              >
                {b.label}
              </Button>
            ))}
          </motion.div>

          <motion.div {...fade(0.44)} className="mt-8 flex items-center gap-2.5">
            {social.map((s) => (
              <a key={s.id} href={safeUrl(s.url)} target="_blank" rel="noopener noreferrer" aria-label={s.label} className="grid h-11 w-11 place-items-center rounded-full border border-line bg-surface text-muted transition hover:-translate-y-0.5 hover:border-accent/50 hover:text-accent">
                <SocialIcon name={s.icon} size={19} />
              </a>
            ))}
            {email && (
              <a href={`mailto:${email}`} aria-label="Email" className="grid h-11 w-11 place-items-center rounded-full border border-line bg-surface text-muted transition hover:-translate-y-0.5 hover:border-accent/50 hover:text-accent">
                <Mail size={19} />
              </a>
            )}
          </motion.div>
        </div>

        {/* profile visual */}
        <motion.div
          {...(on ? { initial: { opacity: 0, scale: 0.92 }, animate: { opacity: 1, scale: 1 }, transition: { duration: 0.9, delay: 0.2 } } : {})}
          className="relative mx-auto w-full max-w-[340px] sm:max-w-[400px]"
        >
          <div className="absolute inset-6 animate-spin-slow rounded-full border border-dashed border-accent/30" aria-hidden />
          <div className="absolute -inset-2 rounded-[2.2rem] bg-gradient-to-br from-accent/40 via-transparent to-accent2/40 opacity-70 blur-xl" aria-hidden />
          <div className="card relative aspect-[4/5] overflow-hidden !rounded-[2rem] p-2">
            <div className="relative grid h-full w-full place-items-center overflow-hidden rounded-[1.6rem] bg-gradient-to-br from-bg2 to-bg">
              {hero.photo || profile.photo ? (
                <img src={thumb(hero.photo || profile.photo, 900)} alt={`Portrait of ${profile.name}`} className="h-full w-full object-cover" loading="eager" />
              ) : (
                <>
                  <div className="bg-grid absolute inset-0 opacity-50" aria-hidden />
                  <Logo size={140} className="relative drop-shadow-[0_0_40px_color-mix(in_srgb,var(--accent)_45%,transparent)]" />
                </>
              )}
              <div className="absolute inset-x-3 bottom-3 rounded-2xl border border-line bg-bg/70 px-4 py-3 backdrop-blur-md">
                <p className="font-display text-sm font-semibold text-fg">{profile.name}</p>
                <p className="text-xs text-muted">{profile.location}</p>
              </div>
            </div>
          </div>
          {floaters.map((f) => (
            <div
              key={f.name}
              className={`absolute ${f.pos} ${f.anim} grid h-12 w-12 place-items-center rounded-2xl border border-line bg-white/95 shadow-xl sm:h-14 sm:w-14`}
              style={{ boxShadow: `0 12px 30px -10px ${brandColor(f.icon) ?? "#000"}88` }}
              aria-hidden
            >
              <TechIcon icon={f.icon} name={f.name} size={f.size} />
            </div>
          ))}
        </motion.div>
      </div>

      <a
        href="#about"
        onClick={(e) => {
          e.preventDefault();
          scrollToId("about");
        }}
        className="absolute bottom-6 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-2 text-[11px] uppercase tracking-[0.2em] text-muted transition hover:text-accent sm:flex"
        aria-label="Scroll to About"
      >
        Scroll
        <motion.span animate={on ? { y: [0, 6, 0] } : {}} transition={{ repeat: Infinity, duration: 1.6 }}>
          <ArrowDown size={16} />
        </motion.span>
      </a>
    </section>
  );
}
