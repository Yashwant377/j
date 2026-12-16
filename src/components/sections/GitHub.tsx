import { useEffect, useState } from "react";
import { AlertTriangle, ExternalLink, GitFork, MapPin, RefreshCw, Star, Users } from "lucide-react";
import { Button, Container, EmptyState, Reveal, SectionHeading, Tag } from "@/components/ui/primitives";
import { GithubIcon } from "@/components/ui/GithubIcon";
import { GITHUB_URL, GITHUB_USER } from "@/data/defaultContent";
import { useSection } from "@/hooks/useSection";
import { fmtDate } from "@/lib/utils";

interface GhUser { login: string; name: string | null; bio: string | null; avatar_url: string; public_repos: number; followers: number; following: number; location: string | null; html_url: string }
interface GhRepo { id: number; name: string; description: string | null; html_url: string; language: string | null; stargazers_count: number; forks_count: number; topics: string[]; updated_at: string; fork: boolean }
interface Data { user: GhUser; repos: GhRepo[] }

const CACHE_KEY = "ym-gh-cache-v1";
const TTL = 15 * 60 * 1000;

async function gh<T>(path: string): Promise<T> {
  const res = await fetch(`https://api.github.com${path}`, { headers: { Accept: "application/vnd.github+json" } });
  if (res.status === 403 || res.status === 429) {
    const reset = res.headers.get("x-ratelimit-reset");
    const when = reset ? new Date(Number(reset) * 1000).toLocaleTimeString() : "a few minutes";
    throw new Error(`GitHub API rate limit reached. Try again after ${when}.`);
  }
  if (res.status === 404) throw new Error("GitHub profile not found.");
  if (!res.ok) throw new Error(`GitHub API error (${res.status}).`);
  return res.json();
}

export function GitHub() {
  const cfg = useSection("github");
  const [data, setData] = useState<Data | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async (force = false) => {
    setLoading(true);
    setError("");
    try {
      if (!force) {
        const raw = localStorage.getItem(CACHE_KEY);
        if (raw) {
          const c = JSON.parse(raw) as { t: number; d: Data };
          if (Date.now() - c.t < TTL) {
            setData(c.d);
            setLoading(false);
            return;
          }
        }
      }
      const [user, repos] = await Promise.all([gh<GhUser>(`/users/${GITHUB_USER}`), gh<GhRepo[]>(`/users/${GITHUB_USER}/repos?per_page=100&sort=updated`)]);
      const d = { user, repos: repos.filter((r) => !r.fork).slice(0, 6) };
      setData(d);
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify({ t: Date.now(), d }));
      } catch { /* ignore */ }
    } catch (e) {
      // fall back to stale cache if there is one
      try {
        const raw = localStorage.getItem(CACHE_KEY);
        if (raw) setData((JSON.parse(raw) as { d: Data }).d);
      } catch { /* ignore */ }
      setError(e instanceof Error ? e.message : "Could not load GitHub data.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  return (
    <section id="github" className="section-y relative bg-bg2/30">
      <Container>
        <SectionHeading eyebrow={cfg.eyebrow} title={cfg.title} description={cfg.description} />

        <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal className="card h-fit p-6">
            {loading && !data ? (
              <div className="space-y-4"><div className="skeleton h-20 w-20 !rounded-full" /><div className="skeleton h-5 w-2/3" /><div className="skeleton h-4 w-full" /></div>
            ) : data ? (
              <>
                <div className="flex items-center gap-4">
                  <img src={data.user.avatar_url} alt={`${data.user.login} on GitHub`} width={72} height={72} loading="lazy" className="h-[72px] w-[72px] rounded-full border border-line" />
                  <div><h3 className="font-display text-lg font-semibold text-fg">{data.user.name ?? data.user.login}</h3><p className="text-sm text-muted">@{data.user.login}</p></div>
                </div>
                {data.user.bio && <p className="mt-4 text-sm text-muted">{data.user.bio}</p>}
                <div className="mt-5 grid grid-cols-3 gap-2 text-center">
                  {[["Repos", data.user.public_repos], ["Followers", data.user.followers], ["Following", data.user.following]].map(([l, v]) => (
                    <div key={l as string} className="rounded-xl border border-line bg-surface p-3"><p className="font-display text-lg font-semibold text-fg">{v}</p><p className="text-[11px] text-muted">{l}</p></div>
                  ))}
                </div>
                {data.user.location && <p className="mt-4 flex items-center gap-2 text-sm text-muted"><MapPin size={14} />{data.user.location}</p>}
              </>
            ) : (
              <div className="flex items-center gap-4"><span className="grid h-14 w-14 place-items-center rounded-full bg-accent/10 text-accent"><GithubIcon size={26} /></span><div><h3 className="font-display text-lg font-semibold text-fg">{GITHUB_USER}</h3><p className="text-sm text-muted">GitHub profile</p></div></div>
            )}
            <Button href={GITHUB_URL} external className="mt-6 w-full" icon={<GithubIcon size={16} />}>Open GitHub profile</Button>
            <p className="mt-4 flex items-start gap-2 text-xs text-muted"><Users size={13} className="mt-0.5 shrink-0" />Numbers come straight from the GitHub API — no contribution statistics are fabricated.</p>
          </Reveal>

          <div>
            {error && (
              <div className="mb-4 flex flex-wrap items-center gap-3 rounded-2xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-500">
                <AlertTriangle size={17} /><span className="flex-1">{error}</span>
                <button onClick={() => load(true)} className="btn btn-ghost btn-sm"><RefreshCw size={13} /> Retry</button>
              </div>
            )}
            {loading && !data ? (
              <div className="grid gap-4 sm:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-40" />)}</div>
            ) : data && data.repos.length ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {data.repos.map((r, i) => (
                  <Reveal key={r.id} delay={i * 0.05}>
                    <a href={r.html_url} target="_blank" rel="noopener noreferrer" className="card card-hover group flex h-full flex-col p-5">
                      <div className="flex items-start justify-between gap-2"><h3 className="truncate font-display text-base font-semibold text-fg">{r.name}</h3><ExternalLink size={15} className="shrink-0 text-muted transition group-hover:text-accent" /></div>
                      <p className="mt-2 line-clamp-2 flex-1 text-sm text-muted">{r.description ?? "No description provided."}</p>
                      <div className="mt-3 flex flex-wrap gap-1.5">{r.language && <Tag className="!text-accent">{r.language}</Tag>}{r.topics.slice(0, 3).map((t) => <Tag key={t}>{t}</Tag>)}</div>
                      <div className="mt-4 flex items-center gap-4 text-xs text-muted"><span className="flex items-center gap-1"><Star size={13} />{r.stargazers_count}</span><span className="flex items-center gap-1"><GitFork size={13} />{r.forks_count}</span><span className="ml-auto">Updated {fmtDate(r.updated_at)}</span></div>
                    </a>
                  </Reveal>
                ))}
              </div>
            ) : !error ? (
              <EmptyState icon={<GithubIcon size={20} />} title="No public repositories yet" text="Repositories will appear here as soon as they are published on GitHub." />
            ) : null}
          </div>
        </div>
      </Container>
    </section>
  );
}
