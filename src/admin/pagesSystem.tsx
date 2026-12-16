/* eslint-disable @typescript-eslint/no-explicit-any */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Archive, ArchiveRestore, Award, Camera, Clock, Download, ExternalLink, FileText, FolderKanban, Inbox, Layers, Mail, MailOpen, Palette, Pencil, Reply, Save, Search, Send, Trash2, Upload, Wand2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { EmptyState, Tag } from "@/components/ui/primitives";
import { api, errMsg } from "@/lib/api";
import { FONT_HEAD, RADIUS } from "@/lib/content";
import { fmtBytes, fmtDate, safeUrl, thumb } from "@/lib/utils";
import { cn } from "@/utils/cn";
import type { Appearance, ContactMessage, MediaAsset } from "@/types";
import { useAdmin } from "./state";
import { Card, FieldWrap, ImageField, PageHeader, Spinner, Toggle } from "./ui";
import { CollectionManager, HistoryButton, ObjectEditor, type Field } from "./forms";
import { uid } from "@/lib/utils";

/* ======================= Overview ======================= */
interface Stats {
  saved: Record<string, any[] | null>;
  recent: { key: string; updatedAt: string; updatedBy: string | null }[];
  lastUpdated: string | null;
  messages: Record<string, number>;
}
const KEY_LABEL: Record<string, string> = { profile: "Profile", hero: "Hero", heroButtons: "Hero buttons", about: "About", aboutCards: "About cards", skillCategories: "Skill categories", skills: "Skills", certifications: "Certifications", projects: "Projects", experiences: "Experience", services: "Services", events: "Events", socials: "Social links", sections: "Sections", navItems: "Navigation", footer: "Footer", appearance: "Appearance", resume: "Resume", seo: "SEO", media: "Media library" };

export function OverviewPage() {
  const { content, user } = useAdmin();
  const [stats, setStats] = useState<Stats | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    api<Stats>("/api/admin?action=stats").then(setStats).catch((e) => setErr(errMsg(e)));
  }, []);
  const photos = content.events.reduce((n, e) => n + e.images.length, 0);
  const msgTotal = stats ? Object.values(stats.messages).reduce((a, b) => a + b, 0) : 0;
  const cards = [
    { label: "Projects", value: content.projects.length, icon: FolderKanban, to: "projects" },
    { label: "Certifications", value: content.certifications.length, icon: Award, to: "certifications" },
    { label: "Events", value: content.events.length, icon: Camera, to: "events" },
    { label: "Gallery photos", value: photos, icon: Layers, to: "events" },
    { label: "Skills", value: content.skills.length, icon: Wand2, to: "skills" },
    { label: "Messages", value: stats ? msgTotal : "–", sub: stats ? `${stats.messages.unread ?? 0} unread` : "", icon: Inbox, to: "messages" },
  ];
  const pub = (list: { status: string }[]) => `${list.filter((x) => x.status === "published").length} published · ${list.filter((x) => x.status === "draft").length} draft`;

  return (
    <>
      <PageHeader title="Overview" description={`Welcome back, ${user?.email}. Here's the state of your portfolio.`} actions={<a href="/" target="_blank" rel="noreferrer" className="btn btn-secondary btn-sm"><ExternalLink size={14} /> View live site</a>} />
      {err && <p className="mb-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-500">{err}</p>}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        {cards.map((c) => (
          <Link key={c.label} to={`/admin/dashboard/${c.to}`} className="card card-hover p-5">
            <c.icon size={18} className="text-accent" />
            <p className="mt-3 font-display text-3xl font-bold text-fg">{c.value}</p>
            <p className="text-sm text-muted">{c.label}{c.sub ? ` · ${c.sub}` : ""}</p>
          </Link>
        ))}
      </div>
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-3 font-display text-base font-semibold text-fg">Website publishing status</h2>
          <ul className="space-y-2 text-sm">
            {[["Projects", content.projects], ["Certifications", content.certifications], ["Events", content.events], ["Skills", content.skills], ["Experience", content.experiences]].map(([l, list]) => (
              <li key={l as string} className="flex justify-between border-b border-line pb-2 last:border-0"><span className="text-muted">{l as string}</span><span className="text-fg">{pub(list as any)}</span></li>
            ))}
          </ul>
          <p className="mt-4 flex items-center gap-2 text-xs text-muted"><Clock size={13} /> Last updated: {stats?.lastUpdated ? fmtDate(stats.lastUpdated, { dateStyle: "medium", timeStyle: "short" }) : "No saved changes yet"}</p>
        </Card>
        <Card>
          <h2 className="mb-3 font-display text-base font-semibold text-fg">Recent updates</h2>
          {!stats ? <Spinner /> : stats.recent.length === 0 ? <p className="text-sm text-muted">Nothing saved yet — the site is showing default content.</p> : (
            <ul className="space-y-2 text-sm">
              {stats.recent.map((r) => (
                <li key={r.key} className="flex justify-between gap-3 border-b border-line pb-2 last:border-0"><span className="text-fg">{KEY_LABEL[r.key] ?? r.key}</span><span className="text-xs text-muted">{fmtDate(r.updatedAt, { dateStyle: "medium", timeStyle: "short" })}</span></li>
              ))}
            </ul>
          )}
        </Card>
      </div>
      <Card className="mt-4">
        <h2 className="mb-2 font-display text-base font-semibold text-fg">System status</h2>
        <ul className="grid gap-2 text-sm sm:grid-cols-3">
          <li className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-emerald-400" /> Database connected</li>
          <li className="flex items-center gap-2"><span className={cn("h-2 w-2 rounded-full", user?.cloudinary ? "bg-emerald-400" : "bg-amber-400")} /> Image storage {user?.cloudinary ? "ready" : "not configured"}</li>
          <li className="flex items-center gap-2"><span className={cn("h-2 w-2 rounded-full", user?.emailEnabled ? "bg-emerald-400" : "bg-amber-400")} /> Email {user?.emailEnabled ? "enabled" : "not configured"}</li>
        </ul>
      </Card>
    </>
  );
}

/* ======================= Messages ======================= */
export function MessagesPage() {
  const { toast, confirm, user } = useAdmin();
  const [list, setList] = useState<ContactMessage[] | null>(null);
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [open, setOpen] = useState<ContactMessage | null>(null);
  const [reply, setReply] = useState("");
  const [sending, setSending] = useState(false);
  const [err, setErr] = useState("");

  const load = useCallback(async () => {
    try {
      const qs = new URLSearchParams({ action: "messages", q, status, from, to });
      const r = await api<{ messages: ContactMessage[]; counts: Record<string, number> }>(`/api/admin?${qs}`);
      setList(r.messages);
      setCounts(r.counts);
      setErr("");
    } catch (e) {
      setErr(errMsg(e));
      setList([]);
    }
  }, [q, status, from, to]);
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  const setSt = async (m: ContactMessage, s: ContactMessage["status"]) => {
    try {
      await api("/api/admin?action=message-update", { body: { id: m.id, status: s } });
      setOpen((o) => (o && o.id === m.id ? { ...o, status: s } : o));
      void load();
    } catch (e) { toast("err", errMsg(e)); }
  };
  const del = async (m: ContactMessage) => {
    if (!(await confirm({ title: "Delete message permanently?", text: `From ${m.name} — “${m.subject}”.`, danger: true, confirmLabel: "Delete" }))) return;
    try { await api("/api/admin?action=message-delete", { body: { id: m.id } }); setOpen(null); toast("ok", "Message deleted"); void load(); } catch (e) { toast("err", errMsg(e)); }
  };
  const send = async (m: ContactMessage) => {
    setSending(true);
    try { await api("/api/admin?action=message-reply", { body: { id: m.id, text: reply } }); toast("ok", "Reply sent"); setReply(""); setOpen(null); void load(); } catch (e) { toast("err", errMsg(e)); }
    setSending(false);
  };
  const view = (m: ContactMessage) => { setOpen(m); setReply(""); if (m.status === "unread") void setSt(m, "read"); };

  return (
    <>
      <PageHeader title="Contact Messages" description="Everything submitted through the public contact form is stored in your Neon database and appears here." actions={<Tag>{counts.unread ?? 0} unread</Tag>} />
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-[200px] flex-1"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input className="input !pl-9" placeholder="Search name, email, subject, text…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search messages" /></div>
        <select className="input !w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter status"><option value="">Inbox (unread + read)</option><option value="unread">Unread</option><option value="read">Read</option><option value="archived">Archived</option></select>
        <input type="date" className="input !w-auto" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
        <input type="date" className="input !w-auto" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
      </div>
      {err && <p className="mb-4 rounded-xl border border-red-400/30 bg-red-400/10 p-3 text-sm text-red-400">{err}</p>}
      {list === null ? <div className="grid place-items-center py-16"><Spinner /></div> : list.length === 0 ? (
        <EmptyState icon={<Inbox size={20} />} title="No messages" text="When someone uses the contact form, their message will show up here." />
      ) : (
        <ul className="space-y-2">
          {list.map((m) => (
            <li key={m.id}>
              <button onClick={() => view(m)} className="card card-hover flex w-full items-start gap-3 p-4 text-left">
                <span className={cn("mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full", m.status === "unread" ? "bg-accent" : "bg-transparent ring-1 ring-line")} />
                <span className="min-w-0 flex-1">
                  <span className="flex justify-between gap-3"><span className={cn("truncate text-sm", m.status === "unread" ? "font-semibold text-fg" : "text-muted")}>{m.name} <span className="text-xs font-normal text-muted">&lt;{m.email}&gt;</span></span><span className="shrink-0 text-xs text-muted">{fmtDate(m.created_at, { dateStyle: "medium", timeStyle: "short" })}</span></span>
                  <span className="block truncate text-sm text-fg">{m.subject}</span>
                  <span className="block truncate text-xs text-muted">{m.message}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.subject} wide
        footer={open && <>
          <button className="btn btn-danger btn-sm" onClick={() => del(open)}><Trash2 size={14} /> Delete</button>
          <button className="btn btn-ghost btn-sm" onClick={() => setSt(open, open.status === "unread" ? "read" : "unread")}>{open.status === "unread" ? <><MailOpen size={14} /> Mark read</> : <><Mail size={14} /> Mark unread</>}</button>
          <button className="btn btn-ghost btn-sm" onClick={() => { void setSt(open, open.status === "archived" ? "read" : "archived"); setOpen(null); }}>{open.status === "archived" ? <><ArchiveRestore size={14} /> Unarchive</> : <><Archive size={14} /> Archive</>}</button>
          <a className="btn btn-primary btn-sm" href={`mailto:${open.email}?subject=${encodeURIComponent("Re: " + open.subject)}`}><Reply size={14} /> Reply in mail app</a>
        </>}>
        {open && (
          <div className="space-y-4">
            <div className="grid gap-1 text-sm"><p><span className="text-muted">From:</span> <span className="text-fg">{open.name}</span> · <a className="text-accent underline" href={`mailto:${open.email}`}>{open.email}</a></p><p className="text-xs text-muted">{fmtDate(open.created_at, { dateStyle: "full", timeStyle: "short" })}</p></div>
            <p className="whitespace-pre-wrap rounded-xl border border-line bg-surface p-4 text-sm leading-relaxed text-fg">{open.message}</p>
            {user?.emailEnabled && (
              <div><FieldWrap label="Quick reply (sent by email)"><textarea className="input" rows={4} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Write your reply…" /></FieldWrap>
                <button className="btn btn-secondary btn-sm mt-2" disabled={sending || reply.trim().length < 2} onClick={() => send(open)}>{sending ? <Spinner /> : <Send size={14} />} Send reply</button></div>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}

/* ======================= Media library / Photo gallery ======================= */
export function MediaPage() {
  const { content, save, uploadFiles, confirm, toast } = useAdmin();
  const input = useRef<HTMLInputElement>(null);
  const [q, setQ] = useState("");
  const [kind, setKind] = useState("all");
  const [over, setOver] = useState(false);
  const [prog, setProg] = useState<Record<number, number>>({});
  const [sel, setSel] = useState<MediaAsset | null>(null);
  const [title, setTitle] = useState("");

  const usage = useMemo(() => {
    const out: Record<string, string[]> = {};
    for (const m of content.media) {
      out[m.id] = Object.entries(content).filter(([k, v]) => k !== "media" && JSON.stringify(v).includes(m.url)).map(([k]) => KEY_LABEL[k] ?? k);
    }
    return out;
  }, [content]);

  const list = content.media.filter((m) => (kind === "all" || m.kind === kind) && m.title.toLowerCase().includes(q.toLowerCase()));
  const upload = async (files: File[]) => {
    if (!files.length) return;
    setProg({});
    const r = await uploadFiles(files, { folder: "library", onProgress: (i, p) => setProg((x) => ({ ...x, [i]: p })) });
    setProg({});
    if (r.length) toast("ok", `${r.length} file${r.length > 1 ? "s" : ""} uploaded`);
  };
  const rename = async () => {
    if (!sel) return;
    await save("media", content.media.map((m) => (m.id === sel.id ? { ...m, title: title.trim() || m.title } : m)));
    setSel(null);
  };
  const remove = async () => {
    if (!sel) return;
    if (!(await confirm({ title: "Delete this file permanently?", text: "It will be removed from the library and from cloud storage.", danger: true, confirmLabel: "Delete" }))) return;
    if (await save("media", content.media.filter((m) => m.id !== sel.id), { quiet: true })) {
      await api("/api/admin?action=media-delete", { body: { publicId: sel.publicId } }).catch(() => undefined);
      toast("ok", "File deleted");
      setSel(null);
    }
  };
  const used = sel ? usage[sel.id] ?? [] : [];
  const pct = Object.values(prog);

  return (
    <>
      <PageHeader title="Photo Gallery & Media Library" description="Upload images and PDFs once, reuse them anywhere. Event photos are managed inside each event; every uploaded file also lands here." actions={<button className="btn btn-primary btn-sm" onClick={() => input.current?.click()}><Upload size={15} /> Upload files</button>} />
      <input ref={input} type="file" hidden multiple accept="image/jpeg,image/png,image/webp,image/gif,image/avif,application/pdf" onChange={(e) => { void upload(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
      <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); void upload(Array.from(e.dataTransfer.files)); }}
        className={cn("mb-4 rounded-2xl border-2 border-dashed p-5 text-center text-sm transition", over ? "border-accent bg-accent/10" : "border-line text-muted")}>
        {pct.length ? <span className="text-fg">Uploading… {Math.round(pct.reduce((a, b) => a + b, 0) / pct.length)}%</span> : "Drop images or PDFs anywhere in this box to upload"}
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-[200px] flex-1"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input className="input !pl-9" placeholder="Search media…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <select className="input !w-auto" value={kind} onChange={(e) => setKind(e.target.value)}><option value="all">All files</option><option value="image">Images</option><option value="document">Documents / PDFs</option></select>
      </div>
      {list.length === 0 ? <EmptyState icon={<Camera size={20} />} title="No media yet" text="Uploaded files will be listed here." /> : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {list.map((m) => (
            <button key={m.id} onClick={() => { setSel(m); setTitle(m.title); }} className="card card-hover overflow-hidden text-left">
              <div className="grid aspect-square place-items-center bg-surface">{m.kind === "image" ? <img src={thumb(m.url, 400)} alt={m.title} loading="lazy" className="h-full w-full object-cover" /> : <FileText size={34} className="text-accent" />}</div>
              <div className="p-3"><p className="truncate text-sm font-medium text-fg">{m.title}</p><p className="text-[11px] text-muted">{m.format.toUpperCase()} · {fmtBytes(m.bytes)}{m.width ? ` · ${m.width}×${m.height}` : ""}</p></div>
            </button>
          ))}
        </div>
      )}
      <Modal open={!!sel} onClose={() => setSel(null)} title="Media details" wide footer={sel && <>
        <button className="btn btn-danger btn-sm" onClick={remove} disabled={used.length > 0} title={used.length ? "Remove it from the content below first" : ""}><Trash2 size={14} /> Delete</button>
        <a className="btn btn-ghost btn-sm" href={sel.url} target="_blank" rel="noreferrer"><ExternalLink size={14} /> Open</a>
        <button className="btn btn-primary btn-sm" onClick={rename}><Save size={14} /> Save title</button></>}>
        {sel && <div className="grid gap-5 sm:grid-cols-2">
          <div className="grid place-items-center overflow-hidden rounded-xl border border-line bg-surface">{sel.kind === "image" ? <img src={thumb(sel.url, 800)} alt={sel.title} className="max-h-80 w-full object-contain" /> : <iframe src={sel.url} title={sel.title} className="h-80 w-full" />}</div>
          <div className="space-y-3 text-sm">
            <FieldWrap label="Title"><input className="input" value={title} onChange={(e) => setTitle(e.target.value)} /></FieldWrap>
            <p className="text-muted">Type: {sel.format.toUpperCase()} · Size: {fmtBytes(sel.bytes)}{sel.width ? ` · ${sel.width}×${sel.height}px` : ""}</p>
            <p className="text-muted">Uploaded {fmtDate(sel.createdAt, { dateStyle: "medium", timeStyle: "short" })}</p>
            <div><p className="mb-1 text-xs font-medium text-muted">Currently used in</p>{used.length ? <div className="flex flex-wrap gap-1.5">{used.map((u) => <Tag key={u} className="!text-accent">{u}</Tag>)}</div> : <p className="text-muted">Not used anywhere — safe to delete.</p>}</div>
            {used.length > 0 && <p className="text-xs text-amber-500">Deletion is blocked while the file is in use. Replace or remove it in those sections first.</p>}
          </div>
        </div>}
      </Modal>
    </>
  );
}

/* ======================= Resume ======================= */
export function ResumePage() {
  const { content, save, confirm } = useAdmin();
  const stored = content.resume;
  const [d, setD] = useState(stored);
  const [busy, setBusy] = useState(false);
  useEffect(() => setD(stored), [stored]);
  const dirty = JSON.stringify(d) !== JSON.stringify(stored);
  const url = safeUrl(d.url);
  return (
    <>
      <PageHeader title="Resume Management" description="Upload a new PDF to replace the current resume. The public Download / View buttons update instantly." actions={<HistoryButton k="resume" />} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card className="space-y-5">
          <FieldWrap label="Resume PDF" help="Upload (PDF, max 10 MB), pick from the library, or paste a URL such as /resume/your-file.pdf."><ImageField value={d.url} accept="any" folder="resume" onChange={(v) => setD({ ...d, url: v, updatedAt: v && v !== stored.url ? new Date().toISOString().slice(0, 10) : d.updatedAt })} /></FieldWrap>
          <FieldWrap label="Last updated date"><input type="date" className="input" value={d.updatedAt?.slice(0, 10) ?? ""} onChange={(e) => setD({ ...d, updatedAt: e.target.value })} /></FieldWrap>
          <div className="flex items-center justify-between rounded-xl border border-line bg-surface px-4 py-3"><div><p className="text-sm font-medium text-fg">Show download button</p><p className="text-xs text-muted">Also controls the navbar Resume button.</p></div><Toggle checked={d.showDownload} onChange={(v) => setD({ ...d, showDownload: v })} label="Show download button" /></div>
          <div className="flex items-center justify-between rounded-xl border border-line bg-surface px-4 py-3"><div><p className="text-sm font-medium text-fg">Show inline preview</p></div><Toggle checked={d.showPreview} onChange={(v) => setD({ ...d, showPreview: v })} label="Show preview" /></div>
          <div className="flex flex-wrap gap-2 border-t border-line pt-4">
            <button className="btn btn-primary" disabled={!dirty || busy} onClick={async () => { setBusy(true); await save("resume", d); setBusy(false); }}>{busy ? <Spinner /> : <Save size={16} />} Save</button>
            <button className="btn btn-danger" disabled={!d.url} onClick={async () => { if (await confirm({ title: "Remove the current resume?", text: "The public resume section will show “not available” until you upload a new one.", danger: true, confirmLabel: "Remove" })) { setBusy(true); await save("resume", { ...d, url: "" }); setBusy(false); } }}><Trash2 size={16} /> Delete resume</button>
          </div>
        </Card>
        <Card>
          <div className="mb-3 flex items-center justify-between"><h2 className="font-display text-base font-semibold text-fg">Preview</h2>{url && <div className="flex gap-2"><a className="btn btn-ghost btn-sm" href={url} target="_blank" rel="noreferrer"><ExternalLink size={13} /> Open</a><a className="btn btn-ghost btn-sm" href={url} download><Download size={13} /> Download</a></div>}</div>
          {url ? <iframe src={url} title="Resume preview" className="h-[520px] w-full rounded-xl border border-line bg-white" /> : <EmptyState icon={<FileText size={20} />} title="No resume uploaded" />}
        </Card>
      </div>
    </>
  );
}

/* ======================= Website customization ======================= */
function ThemePreview({ a }: { a: Appearance }) {
  const dark = a.theme === "dark";
  const style = {
    ["--bg" as string]: dark ? a.bgDark : "#f5f7fb",
    ["--bg2" as string]: dark ? `color-mix(in srgb, ${a.bgDark} 90%, white)` : "#fff",
    ["--fg" as string]: dark ? "#e8edf7" : "#0b1224",
    ["--muted" as string]: dark ? "#8d99b0" : "#526078",
    ["--line" as string]: dark ? "rgba(255,255,255,.1)" : "rgba(15,23,42,.1)",
    ["--surface" as string]: dark ? "rgba(255,255,255,.04)" : "rgba(255,255,255,.8)",
    ["--surface2" as string]: dark ? "rgba(255,255,255,.08)" : "#fff",
    ["--accent" as string]: a.accent,
    ["--accent2" as string]: a.accent2,
    ["--r" as string]: RADIUS[a.radius],
    ["--btn-r" as string]: a.buttonStyle === "pill" ? "999px" : a.buttonStyle === "rounded" ? "14px" : "6px",
    background: "var(--bg)", color: "var(--fg)", fontFamily: FONT_HEAD[a.fontDisplay], borderRadius: "var(--r)",
  } as React.CSSProperties;
  const cardStyle: React.CSSProperties = a.cardStyle === "solid" ? { background: "var(--bg2)" } : a.cardStyle === "outline" ? { background: "transparent" } : {};
  return (
    <div style={style} className="overflow-hidden border border-line p-5">
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: "var(--accent)" }}>Live preview</p>
      <h3 className="mt-2 text-2xl font-bold leading-tight">Building, Automating & <span className="grad-text">Securing the Cloud.</span></h3>
      <p className="mt-2 text-sm" style={{ color: "var(--muted)" }}>Colours, radius, card and button styles update as you edit.</p>
      <div className="mt-4 flex flex-wrap gap-2"><span className="btn btn-primary btn-sm">Primary</span><span className="btn btn-secondary btn-sm">Secondary</span><span className="btn btn-ghost btn-sm">Ghost</span></div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {["AWS Certified", "OCI Certified"].map((t) => (<div key={t} className="card p-4" style={cardStyle}><p className="text-sm font-semibold">{t}</p><p className="text-xs" style={{ color: "var(--muted)" }}>Sample card</p></div>))}
      </div>
    </div>
  );
}

export function CustomizePage() {
  const [tab, setTab] = useState("appearance");
  const [draft, setDraft] = useState<Appearance | null>(null);
  const tabs = [["appearance", "Appearance"], ["layout", "Layout & sections"], ["nav", "Navigation"], ["footer", "Footer"], ["motion", "Animations"]];
  const sel = (o: string[]): Field["options"] => o;
  const appearance: Field[] = [
    { key: "theme", label: "Default theme", type: "select", options: sel(["dark", "light"]), half: true, help: "Visitors can still switch themes." },
    { key: "bgDark", label: "Dark background colour", type: "color", half: true },
    { key: "accent", label: "Primary / accent colour", type: "color", half: true },
    { key: "accent2", label: "Secondary colour", type: "color", half: true },
    { key: "fontDisplay", label: "Heading typography", type: "select", options: [{ value: "space", label: "Space Grotesk" }, { value: "inter", label: "Inter" }, { value: "jakarta", label: "Plus Jakarta Sans" }, { value: "system", label: "System UI" }], half: true },
    { key: "fontSize", label: "Base font size", type: "select", options: [{ value: "sm", label: "Small" }, { value: "md", label: "Medium" }, { value: "lg", label: "Large" }], half: true },
    { key: "radius", label: "Border radius", type: "select", options: sel(["sm", "md", "lg", "xl"]), half: true },
    { key: "spacing", label: "Section spacing", type: "select", options: sel(["compact", "comfortable", "spacious"]), half: true },
    { key: "cardStyle", label: "Card style", type: "select", options: sel(["glass", "solid", "outline"]), half: true },
    { key: "buttonStyle", label: "Button style", type: "select", options: sel(["pill", "rounded", "square"]), half: true },
  ];
  const motion: Field[] = [
    { key: "animations", label: "Enable animations", type: "toggle", help: "Visitors with “reduce motion” enabled always get minimal motion." },
    { key: "intensity", label: "Animation intensity", type: "select", options: sel(["subtle", "normal", "rich"]) },
    { key: "parallax", label: "Parallax / scroll effects", type: "toggle" },
  ];
  const footer: Field[] = [
    { key: "description", label: "Footer description", type: "textarea", rows: 3 },
    { key: "copyright", label: "Copyright text (year is added automatically)", type: "text" },
    { key: "email", label: "Contact email (overrides profile email)", type: "text", half: true },
    { key: "location", label: "Location", type: "text", half: true },
    { key: "showSocials", label: "Show social links", type: "toggle" },
  ];
  const secFields: Field[] = [
    { key: "enabled", label: "Section enabled", type: "toggle" },
    { key: "eyebrow", label: "Eyebrow label", type: "text", half: true },
    { key: "title", label: "Heading", type: "text", half: true },
    { key: "description", label: "Description", type: "textarea", rows: 3 },
  ];
  const navFields: Field[] = [
    { key: "label", label: "Label", type: "text", required: true, half: true },
    { key: "href", label: "Link", type: "text", required: true, half: true, help: "Section anchor (#about) or a full URL." },
    { key: "enabled", label: "Enabled", type: "toggle" },
  ];
  return (
    <>
      <PageHeader title="Website Customization" description="Colours, layout, navigation, footer and motion. Free-text fields are sanitised — scripts and unsafe URLs are rejected by the server." />
      <div className="mb-5 flex flex-wrap gap-2">
        {tabs.map(([id, l]) => <button key={id} onClick={() => setTab(id)} className={cn("rounded-full border px-4 py-2 text-sm font-medium", tab === id ? "border-accent/60 bg-accent/10 text-accent" : "border-line bg-surface text-muted hover:text-fg")}>{id === "appearance" && <Palette size={13} className="mr-1.5 inline" />}{l}</button>)}
      </div>
      {tab === "appearance" && (
        <div className="grid gap-5 xl:grid-cols-[1.2fr_1fr]">
          <ObjectEditor k="appearance" title="Appearance" description="Saved changes go live immediately." fields={appearance} onDraft={setDraft} />
          <div className="xl:sticky xl:top-24 xl:self-start">{draft && <ThemePreview a={draft} />}<p className="mt-2 text-xs text-muted">Preview of your unsaved edits — press “Save changes” to publish.</p></div>
        </div>
      )}
      {tab === "motion" && <ObjectEditor k="appearance" title="Animations" fields={motion} />}
      {tab === "footer" && <ObjectEditor k="footer" title="Footer" fields={footer} />}
      {tab === "layout" && <CollectionManager embedded k="sections" title="Homepage sections" singular="section" description="Reorder with the arrows, toggle visibility and edit headings & descriptions." fields={secFields} titleKey="title" subtitleKey="eyebrow" hasStatus={false} canAdd={false} canDelete={false} make={() => ({})} badges={(it) => <Tag>{it.enabled ? "visible" : "hidden"} · #{it.id}</Tag>} />}
      {tab === "nav" && <CollectionManager embedded k="navItems" title="Navigation links" singular="link" fields={navFields} titleKey="label" subtitleKey="href" hasStatus={false} make={() => ({ id: uid("n"), label: "", href: "#", enabled: true })} badges={(it) => <Tag>{it.enabled ? "enabled" : "disabled"}</Tag>} />}
    </>
  );
}

/* ======================= Account & security ======================= */
export function AccountPage() {
  const { user, toast, logout } = useAdmin();
  const [f, setF] = useState({ current: "", next: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (f.next !== f.confirm) return toast("err", "New passwords do not match");
    setBusy(true);
    try { await api("/api/admin?action=change-password", { body: { current: f.current, next: f.next } }); toast("ok", "Password changed. Other sessions were signed out."); setF({ current: "", next: "", confirm: "" }); } catch (er) { toast("err", errMsg(er)); }
    setBusy(false);
  };
  return (
    <>
      <PageHeader title="Account Settings" description="Your administrator account." />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card><h2 className="mb-3 font-display text-base font-semibold text-fg">Signed in as</h2><p className="text-sm text-fg">{user?.email}</p><p className="text-xs capitalize text-muted">Role: {user?.role}</p><button className="btn btn-secondary mt-4" onClick={logout}>Sign out</button></Card>
        <Card>
          <h2 className="mb-4 font-display text-base font-semibold text-fg">Change password</h2>
          <form onSubmit={submit} className="space-y-3">
            <FieldWrap label="Current password"><input type="password" autoComplete="current-password" className="input" value={f.current} onChange={(e) => setF({ ...f, current: e.target.value })} required /></FieldWrap>
            <FieldWrap label="New password" help="At least 12 characters with letters and numbers."><input type="password" autoComplete="new-password" className="input" value={f.next} onChange={(e) => setF({ ...f, next: e.target.value })} required minLength={12} /></FieldWrap>
            <FieldWrap label="Confirm new password"><input type="password" autoComplete="new-password" className="input" value={f.confirm} onChange={(e) => setF({ ...f, confirm: e.target.value })} required /></FieldWrap>
            <button className="btn btn-primary" disabled={busy}>{busy ? <Spinner /> : <Pencil size={15} />} Update password</button>
          </form>
        </Card>
      </div>
    </>
  );
}

export function SecurityPage() {
  const [data, setData] = useState<{ logins: any[]; audits: any[]; sessions: any[]; currentSession: string } | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => { api<any>("/api/admin?action=logs").then(setData).catch((e) => setErr(errMsg(e))); }, []);
  if (err) return <p className="text-sm text-red-400">{err}</p>;
  if (!data) return <div className="grid place-items-center py-16"><Spinner /></div>;
  const t = (v: string) => fmtDate(v, { dateStyle: "medium", timeStyle: "short" });
  return (
    <>
      <PageHeader title="Security & Activity Logs" description="Login history, active sessions and an audit trail of every content change." />
      <div className="space-y-5">
        <Card><h2 className="mb-3 font-display text-base font-semibold text-fg">Active sessions</h2><ul className="divide-y divide-line text-sm">{data.sessions.map((s) => <li key={s.id} className="flex flex-wrap justify-between gap-2 py-2"><span className="text-fg">{s.ip} {s.id === data.currentSession && <Tag className="ml-1 !text-accent">this device</Tag>}</span><span className="text-xs text-muted">last active {t(s.last_seen_at)}</span></li>)}</ul></Card>
        <Card className="overflow-x-auto"><h2 className="mb-3 font-display text-base font-semibold text-fg">Login history</h2>
          <table className="w-full min-w-[560px] text-left text-sm"><thead className="text-xs text-muted"><tr><th className="pb-2">When</th><th>Email</th><th>Result</th><th>IP</th></tr></thead><tbody className="divide-y divide-line">{data.logins.map((l) => <tr key={l.id}><td className="py-2 text-muted">{t(l.created_at)}</td><td className="text-fg">{l.email}</td><td className={l.success ? "text-emerald-500" : "text-red-400"}>{l.success ? "Success" : "Failed"}</td><td className="text-muted">{l.ip}</td></tr>)}</tbody></table></Card>
        <Card className="overflow-x-auto"><h2 className="mb-3 font-display text-base font-semibold text-fg">Audit log</h2>
          <table className="w-full min-w-[560px] text-left text-sm"><thead className="text-xs text-muted"><tr><th className="pb-2">When</th><th>User</th><th>Action</th><th>Detail</th></tr></thead><tbody className="divide-y divide-line">{data.audits.map((l) => <tr key={l.id}><td className="py-2 text-muted">{t(l.created_at)}</td><td className="text-fg">{l.user_email}</td><td className="font-mono text-xs text-accent">{l.action}</td><td className="text-muted">{l.detail}</td></tr>)}</tbody></table></Card>
      </div>
    </>
  );
}
