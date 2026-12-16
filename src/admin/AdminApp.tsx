import { useState, type FormEvent } from "react";
import { Link, Navigate, Route, Routes, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Award, Briefcase, Camera, Cloud, ExternalLink, FileText, FolderKanban, Home, Image, Inbox, LayoutDashboard,
  Link2, LogOut, Menu, Moon, Palette, Search, Settings, ShieldCheck, Sparkles, Sun, User, Wand2, X, type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { useContent } from "@/lib/content";
import { api, errMsg } from "@/lib/api";
import { useSEO } from "@/hooks/useSEO";
import { cn } from "@/utils/cn";
import { AdminProvider, useAdmin } from "./state";
import { Spinner } from "./ui";
import {
  AboutPage, CertificationsPage, EventsAdminPage, ExperiencePage, HeroPage, ProfilePage, ProjectsPage, SeoPage, ServicesPage, SkillsPage, SocialPage,
} from "./pagesContent";
import { AccountPage, CustomizePage, MediaPage, MessagesPage, OverviewPage, ResumePage, SecurityPage } from "./pagesSystem";

const NAV: { id: string; label: string; icon: LucideIcon; el: () => React.ReactNode }[] = [
  { id: "overview", label: "Overview", icon: LayoutDashboard, el: OverviewPage },
  { id: "profile", label: "Profile Management", icon: User, el: ProfilePage },
  { id: "hero", label: "Hero Section", icon: Sparkles, el: HeroPage },
  { id: "about", label: "About Me", icon: Home, el: AboutPage },
  { id: "skills", label: "Skills Management", icon: Wand2, el: SkillsPage },
  { id: "services", label: "Services", icon: Cloud, el: ServicesPage },
  { id: "certifications", label: "Certifications", icon: Award, el: CertificationsPage },
  { id: "projects", label: "Projects", icon: FolderKanban, el: ProjectsPage },
  { id: "experience", label: "Experience & Education", icon: Briefcase, el: ExperiencePage },
  { id: "events", label: "Events & Memories", icon: Camera, el: EventsAdminPage },
  { id: "gallery", label: "Photo Gallery & Media", icon: Image, el: MediaPage },
  { id: "resume", label: "Resume Management", icon: FileText, el: ResumePage },
  { id: "messages", label: "Contact Messages", icon: Inbox, el: MessagesPage },
  { id: "social", label: "Social Links", icon: Link2, el: SocialPage },
  { id: "customization", label: "Website Customization", icon: Palette, el: CustomizePage },
  { id: "seo", label: "SEO Settings", icon: Search, el: SeoPage },
  { id: "account", label: "Account Settings", icon: Settings, el: AccountPage },
  { id: "security", label: "Security & Activity Logs", icon: ShieldCheck, el: SecurityPage },
];

function Shell({ children, title, subtitle }: { children: React.ReactNode; title: string; subtitle: string }) {
  return (
    <div className="relative grid min-h-[100svh] place-items-center overflow-hidden px-5 py-10">
      <div className="bg-grid absolute inset-0 opacity-50" aria-hidden />
      <div className="absolute left-1/2 top-1/4 h-72 w-72 -translate-x-1/2 rounded-full bg-accent/20 blur-[110px]" aria-hidden />
      <div className="card relative w-full max-w-md p-7 sm:p-9">
        <Logo size={48} />
        <h1 className="mt-5 font-display text-2xl font-bold text-fg">{title}</h1>
        <p className="mt-1 text-sm text-muted">{subtitle}</p>
        <div className="mt-6">{children}</div>
        <Link to="/" className="mt-6 inline-block text-xs text-muted hover:text-accent">← Back to portfolio</Link>
      </div>
    </div>
  );
}

function Login() {
  const { user, ready, login } = useAdmin();
  const nav = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [forgot, setForgot] = useState(false);
  const [info, setInfo] = useState("");
  useSEO({ title: "Admin login", description: "Administrator sign-in", noindex: true });

  if (ready && user) return <Navigate to="/admin/dashboard" replace />;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    setInfo("");
    try {
      if (forgot) {
        const r = await api<{ emailConfigured: boolean }>("/api/admin?action=forgot", { body: { email } });
        setInfo(r.emailConfigured ? "If that address belongs to the administrator, a reset link has been emailed (valid for 30 minutes)." : "Email delivery is not configured (RESEND_API_KEY). Reset the password by deleting the admin row in Neon and redeploying with new ADMIN_EMAIL / ADMIN_PASSWORD — see README.");
      } else {
        await login(email, password);
        nav("/admin/dashboard");
      }
    } catch (e2) {
      setErr(errMsg(e2));
    }
    setBusy(false);
  };

  return (
    <Shell title={forgot ? "Reset password" : "Admin sign in"} subtitle={forgot ? "Enter your administrator email to receive a reset link." : "Restricted area. Authorised administrators only."}>
      <form onSubmit={submit} className="space-y-4">
        <div><label htmlFor="a-email" className="mb-1.5 block text-xs font-medium text-muted">Email</label><input id="a-email" type="email" autoComplete="username" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        {!forgot && <div><label htmlFor="a-pass" className="mb-1.5 block text-xs font-medium text-muted">Password</label><input id="a-pass" type="password" autoComplete="current-password" required className="input" value={password} onChange={(e) => setPassword(e.target.value)} /></div>}
        {err && <p role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-400">{err}</p>}
        {info && <p className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-sm text-emerald-500">{info}</p>}
        <button className="btn btn-primary w-full" disabled={busy}>{busy && <Spinner />} {forgot ? "Send reset link" : "Sign in"}</button>
        <button type="button" className="w-full text-center text-xs text-muted hover:text-accent" onClick={() => { setForgot(!forgot); setErr(""); setInfo(""); }}>{forgot ? "← Back to sign in" : "Forgot password?"}</button>
      </form>
    </Shell>
  );
}

function Reset() {
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const [pw, setPw] = useState("");
  const [pw2, setPw2] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [done, setDone] = useState(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (pw !== pw2) return setErr("Passwords do not match");
    setBusy(true);
    setErr("");
    try {
      await api("/api/admin?action=reset", { body: { token: sp.get("token") ?? "", password: pw } });
      setDone(true);
      setTimeout(() => nav("/admin/login"), 1800);
    } catch (e2) { setErr(errMsg(e2)); }
    setBusy(false);
  };
  return (
    <Shell title="Choose a new password" subtitle="Minimum 12 characters, with letters and numbers.">
      {done ? <p className="text-sm text-emerald-500">Password updated. Redirecting to sign in…</p> : (
        <form onSubmit={submit} className="space-y-4">
          <input type="password" autoComplete="new-password" required minLength={12} className="input" placeholder="New password" value={pw} onChange={(e) => setPw(e.target.value)} aria-label="New password" />
          <input type="password" autoComplete="new-password" required className="input" placeholder="Confirm password" value={pw2} onChange={(e) => setPw2(e.target.value)} aria-label="Confirm password" />
          {err && <p role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 px-3 py-2 text-sm text-red-400">{err}</p>}
          <button className="btn btn-primary w-full" disabled={busy}>{busy && <Spinner />} Update password</button>
        </form>
      )}
    </Shell>
  );
}

function Dashboard() {
  const { user, ready, logout } = useAdmin();
  const { theme, toggleTheme } = useContent();
  const { page = "overview" } = useParams();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  useSEO({ title: "Admin dashboard", description: "Portfolio content management", noindex: true });

  if (!ready) return <div className="grid min-h-screen place-items-center"><Spinner className="text-accent" /></div>;
  if (!user) return <Navigate to="/admin/login" replace />;
  const current = NAV.find((n) => n.id === page);
  if (!current) return <Navigate to="/admin/dashboard" replace />;
  const Page = current.el;

  const side = (
    <nav className="flex h-full flex-col" aria-label="Admin">
      <div className="flex items-center gap-3 px-4 py-5"><Logo size={34} /><div><p className="font-display text-sm font-semibold text-fg">Portfolio CMS</p><p className="text-[11px] text-muted">Admin dashboard</p></div></div>
      <ul className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-4">
        {NAV.map((n) => (
          <li key={n.id}>
            <Link to={`/admin/dashboard/${n.id}`} onClick={() => setOpen(false)} className={cn("flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition", page === n.id ? "bg-accent/10 font-medium text-accent" : "text-muted hover:bg-surface hover:text-fg")} aria-current={page === n.id ? "page" : undefined}>
              <n.icon size={17} /> {n.label}
            </Link>
          </li>
        ))}
      </ul>
      <div className="border-t border-line p-3">
        <button onClick={async () => { await logout(); nav("/admin/login"); }} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted transition hover:bg-red-500/10 hover:text-red-400"><LogOut size={17} /> Sign out</button>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[270px_1fr]">
      <aside className="sticky top-0 hidden h-screen border-r border-line bg-bg2/60 lg:block">{side}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden"><div className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} /><aside className="absolute inset-y-0 left-0 w-[280px] border-r border-line bg-bg2">{side}</aside></div>
      )}
      <div className="min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-line bg-bg/80 px-4 py-3 backdrop-blur-xl sm:px-8">
          <div className="flex items-center gap-3"><button className="grid h-10 w-10 place-items-center rounded-full border border-line lg:hidden" onClick={() => setOpen((v) => !v)} aria-label="Toggle menu">{open ? <X size={18} /> : <Menu size={18} />}</button><span className="hidden text-sm text-muted sm:block">{current.label}</span></div>
          <div className="flex items-center gap-2">
            <a href="/" target="_blank" rel="noreferrer" className="btn btn-ghost btn-sm"><ExternalLink size={14} /> View site</a>
            <button onClick={toggleTheme} className="grid h-9 w-9 place-items-center rounded-full border border-line text-muted hover:text-fg" aria-label="Toggle theme">{theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}</button>
          </div>
        </header>
        <main className="mx-auto max-w-5xl px-4 py-8 sm:px-8"><Page key={page} /></main>
      </div>
    </div>
  );
}

export default function AdminApp() {
  return (
    <AdminProvider>
      <Routes>
        <Route path="login" element={<Login />} />
        <Route path="reset" element={<Reset />} />
        <Route path="dashboard" element={<Dashboard />} />
        <Route path="dashboard/:page" element={<Dashboard />} />
        <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
      </Routes>
    </AdminProvider>
  );
}
