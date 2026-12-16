/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Copy, Eye, History, Pencil, Plus, RotateCcw, Save, Search, Trash2 } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { EmptyState } from "@/components/ui/primitives";
import { api, errMsg } from "@/lib/api";
import { TechIcon } from "@/lib/icons";
import { fmtDate, move, thumb, uid } from "@/lib/utils";
import { cn } from "@/utils/cn";
import type { Content, ContentKey, Status } from "@/types";
import { useAdmin } from "./state";
import { Card, FieldWrap, GalleryField, ImageField, PageHeader, Spinner, StatusBadge, TechIconField, Toggle } from "./ui";

type Rec = Record<string, any>;
type Opt = string | { value: string; label: string };

export type FieldType = "text" | "textarea" | "url" | "date" | "select" | "tags" | "lines" | "image" | "file" | "gallery" | "toggle" | "color" | "techicon";
export interface Field {
  key: string;
  label: string;
  type: FieldType;
  options?: Opt[];
  optionsFrom?: (c: Content) => { value: string; label: string }[];
  placeholder?: string;
  help?: string;
  half?: boolean;
  folder?: string;
  coverKey?: string;
  rows?: number;
  required?: boolean;
}

/* ---------- text-list inputs keep their own text so commas/newlines can be typed ---------- */
function ListInput({ value, onChange, mode, rows, placeholder }: { value: string[]; onChange: (v: string[]) => void; mode: "tags" | "lines"; rows?: number; placeholder?: string }) {
  const sep = mode === "tags" ? /,/ : /\n/;
  const [text, setText] = useState((value ?? []).join(mode === "tags" ? ", " : "\n"));
  const commit = (t: string) => onChange(t.split(sep).map((s) => s.trim()).filter(Boolean));
  return mode === "tags" ? (
    <input className="input" value={text} placeholder={placeholder ?? "Comma separated"} onChange={(e) => { setText(e.target.value); commit(e.target.value); }} />
  ) : (
    <textarea className="input" rows={rows ?? 4} value={text} placeholder={placeholder ?? "One per line"} onChange={(e) => { setText(e.target.value); commit(e.target.value); }} />
  );
}

export function FieldRenderer({ field, item, patch, content }: { field: Field; item: Rec; patch: (p: Rec) => void; content: Content }) {
  const v = item[field.key];
  const set = (val: unknown) => patch({ [field.key]: val });
  const opts: Opt[] = field.optionsFrom ? field.optionsFrom(content) : field.options ?? [];
  let input: ReactNode;
  switch (field.type) {
    case "textarea":
      input = <textarea className="input" rows={field.rows ?? 4} value={v ?? ""} placeholder={field.placeholder} onChange={(e) => set(e.target.value)} />;
      break;
    case "date":
      input = <input type="date" className="input" value={(v ?? "").slice(0, 10)} onChange={(e) => set(e.target.value)} />;
      break;
    case "url":
      input = <input type="url" className="input" value={v ?? ""} placeholder={field.placeholder ?? "https://…"} onChange={(e) => set(e.target.value)} />;
      break;
    case "select":
      input = (
        <select className="input" value={v ?? ""} onChange={(e) => set(e.target.value)}>
          {!opts.some((o) => (typeof o === "string" ? o : o.value) === (v ?? "")) && <option value={v ?? ""}>{v || "— select —"}</option>}
          {opts.map((o) => (typeof o === "string" ? <option key={o} value={o}>{o}</option> : <option key={o.value} value={o.value}>{o.label}</option>))}
        </select>
      );
      break;
    case "tags":
    case "lines":
      input = <ListInput key={item.id} value={v ?? []} onChange={set} mode={field.type} rows={field.rows} placeholder={field.placeholder} />;
      break;
    case "image":
      input = <ImageField value={v ?? ""} onChange={set} folder={field.folder} accept="image" />;
      break;
    case "file":
      input = <ImageField value={v ?? ""} onChange={set} folder={field.folder} accept="any" />;
      break;
    case "gallery":
      input = <GalleryField value={v ?? []} onChange={set} folder={field.folder ?? "gallery"} cover={field.coverKey ? item[field.coverKey] : undefined} onCover={field.coverKey ? (u) => patch({ [field.coverKey!]: u }) : undefined} />;
      break;
    case "toggle":
      return (
        <div className={cn("flex items-center justify-between gap-4 rounded-xl border border-line bg-surface px-4 py-3", field.half ? "" : "sm:col-span-2")}>
          <div><p className="text-sm font-medium text-fg">{field.label}</p>{field.help && <p className="text-xs text-muted">{field.help}</p>}</div>
          <Toggle checked={Boolean(v)} onChange={set} label={field.label} />
        </div>
      );
    case "color":
      input = (
        <div className="flex items-center gap-2">
          <input type="color" value={/^#[0-9a-f]{6}$/i.test(v) ? v : "#000000"} onChange={(e) => set(e.target.value)} className="h-10 w-14 cursor-pointer rounded-lg border border-line bg-surface p-1" aria-label={field.label} />
          <input className="input font-mono" value={v ?? ""} maxLength={7} onChange={(e) => set(e.target.value)} />
        </div>
      );
      break;
    case "techicon":
      input = <TechIconField value={v ?? ""} onChange={set} name={item.name ?? ""} />;
      break;
    default:
      input = <input className="input" value={v ?? ""} placeholder={field.placeholder} onChange={(e) => set(e.target.value)} />;
  }
  return <FieldWrap label={field.label + (field.required ? " *" : "")} help={field.help} className={field.half ? "" : "sm:col-span-2"}>{input}</FieldWrap>;
}

function FieldGrid({ fields, item, patch }: { fields: Field[]; item: Rec; patch: (p: Rec) => void }) {
  const { content } = useAdmin();
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((f) => <FieldRenderer key={f.key} field={f} item={item} patch={patch} content={content} />)}
    </div>
  );
}

/* ---------- Revision history ---------- */
export function HistoryButton({ k }: { k: ContentKey }) {
  const { confirm, toast, refresh } = useAdmin();
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Rec[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!open) return;
    setRows(null);
    setErr("");
    api<{ revisions: Rec[] }>(`/api/admin?action=revisions&key=${k}`).then((r) => setRows(r.revisions)).catch((e) => setErr(errMsg(e)));
  }, [open, k]);
  const restore = async (id: number) => {
    if (!(await confirm({ title: "Restore this version?", text: "Current content is kept in history, so you can undo this.", confirmLabel: "Restore" }))) return;
    try {
      await api("/api/admin?action=restore", { body: { id } });
      await refresh();
      toast("ok", "Previous version restored");
      setOpen(false);
    } catch (e) {
      toast("err", errMsg(e));
    }
  };
  return (
    <>
      <button className="btn btn-ghost btn-sm" onClick={() => setOpen(true)}><History size={14} /> History</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Revision history">
        {err ? <p className="text-sm text-red-400">{err}</p> : rows === null ? <div className="grid place-items-center py-8"><Spinner /></div> : rows.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted">No earlier versions yet. A snapshot is stored every time you save changes.</p>
        ) : (
          <ul className="divide-y divide-line">
            {rows.map((r) => (
              <li key={r.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div><p className="text-fg">{fmtDate(r.created_at, { dateStyle: "medium", timeStyle: "short" })}</p><p className="text-xs text-muted">by {r.created_by ?? "unknown"}{r.items != null ? ` · ${r.items} items` : ""}</p></div>
                <button className="btn btn-secondary btn-sm" onClick={() => restore(r.id)}><RotateCcw size={13} /> Restore</button>
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </>
  );
}

/* ---------- Object editor (profile, hero, about, seo…) ---------- */
export function ObjectEditor({ k, title, description, fields, onDraft, children }: { k: ContentKey; title: string; description?: string; fields: Field[]; onDraft?: (d: any) => void; children?: ReactNode }) {
  const { content, save, meta } = useAdmin();
  const stored = content[k] as Rec;
  const [draft, setDraft] = useState<Rec>(stored);
  const [busy, setBusy] = useState(false);
  useEffect(() => setDraft(stored), [stored]);
  useEffect(() => onDraft?.(draft), [draft]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = JSON.stringify(draft) !== JSON.stringify(stored);
  const m = meta[k];

  const doSave = async () => {
    setBusy(true);
    await save(k, draft as any);
    setBusy(false);
  };

  return (
    <Card>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-fg">{title}</h2>
          {description && <p className="text-sm text-muted">{description}</p>}
          {m && <p className="mt-1 text-xs text-muted">Last saved {fmtDate(m.updatedAt, { dateStyle: "medium", timeStyle: "short" })}{m.updatedBy ? ` by ${m.updatedBy}` : ""}</p>}
        </div>
        <HistoryButton k={k} />
      </div>
      <FieldGrid fields={fields} item={draft} patch={(p) => setDraft((d) => ({ ...d, ...p }))} />
      {children}
      <div className="mt-6 flex items-center gap-3 border-t border-line pt-4">
        <button className="btn btn-primary" onClick={doSave} disabled={!dirty || busy}>{busy ? <Spinner /> : <Save size={16} />} Save changes</button>
        {dirty && <button className="btn btn-ghost" onClick={() => setDraft(stored)}>Discard</button>}
        {dirty && <span className="text-xs text-amber-500">Unsaved changes</span>}
      </div>
    </Card>
  );
}

/* ---------- Collection manager (list + modal form) ---------- */
export interface CollectionProps {
  k: ContentKey;
  title: string;
  singular: string;
  description?: string;
  fields: Field[];
  make: () => Rec;
  titleKey: string;
  subtitleKey?: string;
  imageKey?: string;
  iconKey?: string;
  filterKey?: string;
  filterLabel?: string;
  filterOptions?: (c: Content) => { value: string; label: string }[];
  hasStatus?: boolean;
  canAdd?: boolean;
  canDelete?: boolean;
  addToTop?: boolean;
  embedded?: boolean;
  prepare?: (item: Rec, all: Rec[]) => Rec;
  preview?: (item: Rec) => ReactNode;
  badges?: (item: Rec) => ReactNode;
}

export function CollectionManager(p: CollectionProps) {
  const { content, save, confirm, toast } = useAdmin();
  const hasStatus = p.hasStatus ?? true;
  const items = (content[p.k] as Rec[]) ?? [];
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [fv, setFv] = useState("all");
  const [editing, setEditing] = useState<Rec | null>(null);
  const [isNew, setIsNew] = useState(false);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<Rec | null>(null);

  const filterOpts = p.filterOptions ? p.filterOptions(content) : [];
  const filtering = q !== "" || status !== "all" || fv !== "all";
  const rows = useMemo(
    () => items.filter((it) => (status === "all" || it.status === status) && (fv === "all" || it[p.filterKey ?? ""] === fv) && (!q || JSON.stringify(it).toLowerCase().includes(q.toLowerCase()))),
    [items, q, status, fv, p.filterKey],
  );

  const commit = (next: Rec[]) => save(p.k, next as any);
  const openNew = () => { setEditing(p.make()); setIsNew(true); };
  const patch = (pt: Rec) => setEditing((e) => (e ? { ...e, ...pt } : e));

  const doSave = async (forceStatus?: Status) => {
    if (!editing) return;
    for (const f of p.fields) {
      if (f.required && !String(editing[f.key] ?? "").trim()) return toast("err", `${f.label} is required`);
    }
    let item = { ...editing };
    if (forceStatus) item.status = forceStatus;
    if (p.prepare) item = p.prepare(item, items);
    const next = isNew ? (p.addToTop ? [item, ...items] : [...items, item]) : items.map((x) => (x.id === item.id ? item : x));
    setBusy(true);
    const ok = await commit(next);
    setBusy(false);
    if (ok) setEditing(null);
  };

  const remove = async (it: Rec) => {
    if (!(await confirm({ title: `Delete this ${p.singular}?`, text: `"${it[p.titleKey] || "Untitled"}" will be permanently removed. This can be undone from History.`, danger: true, confirmLabel: "Delete" }))) return;
    await commit(items.filter((x) => x.id !== it.id));
  };
  const toggle = (it: Rec) => commit(items.map((x) => (x.id === it.id ? { ...x, status: x.status === "published" ? "draft" : "published" } : x)));
  const dup = (it: Rec) => commit([...items, { ...it, id: uid("c"), [p.titleKey]: `${it[p.titleKey]} (copy)`, ...(hasStatus ? { status: "draft" } : {}), ...(it.slug ? { slug: `${it.slug}-copy-${Math.random().toString(36).slice(2, 5)}` } : {}) }]);
  const shift = (it: Rec, d: number) => {
    const i = items.findIndex((x) => x.id === it.id);
    void commit(move(items, i, i + d));
  };

  return (
    <div>
      {!p.embedded && <PageHeader title={p.title} description={p.description} actions={<><HistoryButton k={p.k} />{(p.canAdd ?? true) && <button className="btn btn-primary btn-sm" onClick={openNew}><Plus size={15} /> Add {p.singular}</button>}</>} />}
      {p.embedded && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="font-display text-lg font-semibold text-fg">{p.title}</h2>{p.description && <p className="text-sm text-muted">{p.description}</p>}</div>
          <div className="flex gap-2"><HistoryButton k={p.k} />{(p.canAdd ?? true) && <button className="btn btn-primary btn-sm" onClick={openNew}><Plus size={15} /> Add {p.singular}</button>}</div>
        </div>
      )}

      <div className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-[180px] flex-1">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <input className="input !pl-9" placeholder={`Search ${p.title.toLowerCase()}…`} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search" />
        </div>
        {hasStatus && (
          <select className="input !w-auto" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="all">All statuses</option><option value="published">Published</option><option value="draft">Draft</option><option value="archived">Archived</option>
          </select>
        )}
        {p.filterKey && (
          <select className="input !w-auto" value={fv} onChange={(e) => setFv(e.target.value)} aria-label={p.filterLabel ?? "Filter"}>
            <option value="all">{p.filterLabel ?? "All"}</option>
            {filterOpts.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        )}
      </div>

      {items.length === 0 ? (
        <EmptyState icon={<Plus size={20} />} title={`No ${p.title.toLowerCase()} yet`} text={`Add your first ${p.singular} to get started.`} action={(p.canAdd ?? true) ? <button className="btn btn-primary btn-sm" onClick={openNew}><Plus size={15} /> Add {p.singular}</button> : undefined} />
      ) : rows.length === 0 ? (
        <EmptyState icon={<Search size={20} />} title="Nothing matches your filters" />
      ) : (
        <ul className="space-y-2.5">
          {rows.map((it) => {
            const idx = items.findIndex((x) => x.id === it.id);
            const img = p.imageKey ? it[p.imageKey] : "";
            return (
              <li key={it.id} className="card flex flex-wrap items-center gap-3 p-3 sm:flex-nowrap">
                <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-white/90">
                  {p.iconKey ? <TechIcon icon={it[p.iconKey]} name={it[p.titleKey] ?? "?"} size={26} /> : img ? <img src={thumb(img, 120)} alt="" className="h-full w-full object-cover" loading="lazy" /> : <span className="bg-transparent text-xs font-bold text-slate-400">{String(it[p.titleKey] ?? "?").slice(0, 1).toUpperCase()}</span>}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-fg">{it[p.titleKey] || <span className="text-muted">Untitled</span>}</p>
                  <p className="truncate text-xs text-muted">{p.subtitleKey ? (Array.isArray(it[p.subtitleKey]) ? it[p.subtitleKey].join(", ") : it[p.subtitleKey]) : ""}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">{hasStatus && <StatusBadge status={it.status} />}{p.badges?.(it)}</div>
                </div>
                <div className="flex shrink-0 flex-wrap items-center gap-1">
                  {!filtering && <>
                    <button className="btn btn-ghost btn-sm !px-2" onClick={() => shift(it, -1)} disabled={idx === 0} aria-label="Move up"><ArrowUp size={14} /></button>
                    <button className="btn btn-ghost btn-sm !px-2" onClick={() => shift(it, 1)} disabled={idx === items.length - 1} aria-label="Move down"><ArrowDown size={14} /></button>
                  </>}
                  {p.preview && <button className="btn btn-ghost btn-sm !px-2" onClick={() => setView(it)} aria-label="Preview"><Eye size={14} /></button>}
                  {hasStatus && <button className="btn btn-ghost btn-sm" onClick={() => toggle(it)}>{it.status === "published" ? "Unpublish" : "Publish"}</button>}
                  {(p.canAdd ?? true) && <button className="btn btn-ghost btn-sm !px-2" onClick={() => dup(it)} aria-label="Duplicate"><Copy size={14} /></button>}
                  <button className="btn btn-secondary btn-sm" onClick={() => { setEditing({ ...it }); setIsNew(false); }}><Pencil size={13} /> Edit</button>
                  {(p.canDelete ?? true) && <button className="btn btn-danger btn-sm !px-2" onClick={() => remove(it)} aria-label="Delete"><Trash2 size={14} /></button>}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <Modal
        open={!!editing}
        onClose={() => !busy && setEditing(null)}
        title={`${isNew ? "Add" : "Edit"} ${p.singular}`}
        wide
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => setEditing(null)} disabled={busy}>Cancel</button>
            {p.preview && editing && <button className="btn btn-ghost" onClick={() => setView(editing)}><Eye size={15} /> Preview</button>}
            <button className="btn btn-secondary" onClick={() => doSave()} disabled={busy}>{busy ? <Spinner /> : <Save size={15} />} Save</button>
            {hasStatus && editing?.status !== "published" && <button className="btn btn-primary" onClick={() => doSave("published")} disabled={busy}>Save & publish</button>}
          </>
        }
      >
        {editing && (
          <div className="space-y-4">
            {hasStatus && (
              <FieldWrap label="Status" help="Only “Published” items are visible on the public website.">
                <select className="input" value={editing.status} onChange={(e) => patch({ status: e.target.value })}>
                  <option value="draft">Draft</option><option value="published">Published</option><option value="archived">Archived</option>
                </select>
              </FieldWrap>
            )}
            <FieldGrid fields={p.fields} item={editing} patch={patch} />
          </div>
        )}
      </Modal>

      <Modal open={!!view} onClose={() => setView(null)} title="Preview — as visitors will see it" wide>
        {view && p.preview?.(view)}
      </Modal>
    </div>
  );
}
