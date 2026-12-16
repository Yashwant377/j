import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { FileText, Menu, Moon, Sun, X } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { Logo } from "@/components/ui/Logo";
import { useContent } from "@/lib/content";
import { scrollToId } from "@/hooks/useSection";
import { cn } from "@/utils/cn";

export function Navbar() {
  const { content, theme, toggleTheme } = useContent();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState("home");
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const isHome = pathname === "/";
  const items = content.navItems.filter(
    (n) => n.enabled && !(n.href === "#events" && content.events.length === 0),
  );

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!isHome) return;
    const ids = items.map((i) => i.href.replace("#", "")).filter(Boolean);
    const obs = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    const t = setTimeout(() => ids.forEach((id) => document.getElementById(id) && obs.observe(document.getElementById(id)!)), 300);
    return () => {
      clearTimeout(t);
      obs.disconnect();
    };
  }, [isHome, items.length]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  const go = (e: React.MouseEvent, href: string) => {
    if (!href.startsWith("#")) return;
    e.preventDefault();
    setOpen(false);
    const id = href.slice(1);
    if (isHome) scrollToId(id);
    else {
      navigate("/");
      setTimeout(() => scrollToId(id), 350);
    }
  };

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300",
        scrolled ? "border-b border-line bg-bg/70 py-2.5 backdrop-blur-xl" : "border-b border-transparent py-4",
      )}
    >
      <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-5 sm:px-8" aria-label="Primary">
        <a href="/#home" onClick={(e) => go(e, "#home")} className="flex items-center gap-2.5" aria-label="Home">
          <Logo size={34} />
          <span className="hidden font-display text-sm font-semibold tracking-tight text-fg sm:block">
            Yashwant<span className="text-muted"> Kumar Mahto</span>
          </span>
        </a>

        <ul className="hidden items-center gap-1 lg:flex">
          {items.map((n) => {
            const isActive = isHome && active === n.href.slice(1);
            return (
              <li key={n.id}>
                <a
                  href={`/${n.href}`}
                  onClick={(e) => go(e, n.href)}
                  className={cn(
                    "relative rounded-full px-3.5 py-2 text-sm font-medium transition-colors",
                    isActive ? "text-fg" : "text-muted hover:text-fg",
                  )}
                  aria-current={isActive ? "true" : undefined}
                >
                  {isActive && (
                    <motion.span layoutId="nav-pill" className="absolute inset-0 -z-10 rounded-full bg-surface2 ring-1 ring-line" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
                  )}
                  {n.label}
                </a>
              </li>
            );
          })}
        </ul>

        <div className="flex items-center gap-2">
          <button onClick={toggleTheme} className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-muted transition hover:text-fg" aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
          </button>
          {content.resume.showDownload && (
            <a href="/#resume" onClick={(e) => go(e, "#resume")} className="btn btn-primary btn-sm hidden sm:inline-flex">
              <FileText size={15} /> Resume
            </a>
          )}
          <button onClick={() => setOpen((v) => !v)} className="grid h-10 w-10 place-items-center rounded-full border border-line bg-surface text-fg lg:hidden" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open}>
            {open ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-x-3 top-full mt-2 overflow-hidden rounded-3xl border border-line bg-bg2/95 p-3 shadow-2xl backdrop-blur-xl lg:hidden"
          >
            <ul className="flex flex-col">
              {items.map((n) => (
                <li key={n.id}>
                  <a
                    href={`/${n.href}`}
                    onClick={(e) => go(e, n.href)}
                    className={cn("block rounded-2xl px-4 py-3 text-base font-medium", isHome && active === n.href.slice(1) ? "bg-surface2 text-accent" : "text-fg hover:bg-surface")}
                  >
                    {n.label}
                  </a>
                </li>
              ))}
              {content.resume.showDownload && (
                <li className="mt-2 px-1">
                  <a href="/#resume" onClick={(e) => go(e, "#resume")} className="btn btn-primary w-full">
                    <FileText size={16} /> Resume
                  </a>
                </li>
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
