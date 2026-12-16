import { useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, FileText, FolderOpen, ImageIcon, Loader2, Trash2, Upload, X } from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { TechIcon, lucideNames, techLogos } from "@/lib/icons";
import { thumb, uid } from "@/lib/utils";
import { cn } from "@/utils/cn";
import type { GalleryImage, Status } from "@/types";
import { useAdmin } from "./state";

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("animate-spin", className)} size={18} />;
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-fg">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const STATUS_CLS: Record<Status, string> = {
  published: "border-emerald-400/30 bg-emerald-400/10 text-emerald-500",
  draft: "border-amber-400/30 bg-amber-400/10 text-amber-500",
  archived: "border-slate-400/30 bg-slate-400/10 text-slate-400",
};
export function StatusBadge({ status }: { status: Status }) {
  return <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize", STATUS_CLS[status])}>{status}</span>;
}

export function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} aria-label={label} onClick={() => onChange(!checked)} className={cn("relative h-6 w-11 shrink-0 rounded-full border transition", checked ? "border-accent bg-accent/30" : "border-line bg-surface2")}>
      <span className={cn("absolute top-0.5 h-4.5 w-4.5 rounded-full bg-fg transition-all", checked ? "left-[22px] !bg-accent" : "left-0.5")} style={{ height: 18, width: 18 }} />
    </button>
  );
}

export function FieldWrap({ label, help, children, className }: { label: string; help?: string; children: ReactNode; className?: string }) {
  return (
    <div className={className}>
      <label className="mb-1.5 block text-xs font-medium text-muted">{label}</label>
      {children}
      {help && <p className="mt-1 text-[11px] text-muted/80">{help}</p>}
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("card p-5", className)}>{children}</div>;
}

/* ---------- Media picker ---------- */
export function MediaPicker({ open, onClose, onPick, kind }: { open: boolean; onClose: () => void; onPick: (url: string) => void; kind: "image" | "any" }) {
  const { content } = useAdmin();
  const [q, setQ] = useState("");
  const list = content.media.filter((m) => (kind === "any" || m.kind === "image") && m.title.toLowerCase().includes(q.toLowerCase()));
  return (
    <Modal open={open} onClose={onClose} title="Choose from media library" wide>
      <input className="input mb-4" placeholder="Search media…" value={q} onChange={(e) => setQ(e.target.value)} />
      {list.length === 0 ? (
        <p className="py-8 text-center text-sm text-muted">No media yet. Upload files first.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {list.map((m) => (
            <button key={m.id} onClick={() => { onPick(m.url); onClose(); }} className="group overflow-hidden rounded-xl border border-line text-left transition hover:border-accent">
              <div className="grid aspect-square place-items-center bg-surface">
                {m.kind === "image" ? <img src={thumb(m.url, 300)} alt={m.title} loading="lazy" className="h-full w-full object-cover" /> : <FileText className="text-accent" />}
              </div>
              <p className="truncate px-2 py-1.5 text-[11px] text-muted">{m.title}</p>
            </button>
          ))}
        </div>
      )}
    </Modal>
  );
}

/* ---------- Single image / file field ---------- */
export function ImageField({ value, onChange, folder = "misc", accept = "image" }: { value: string; onChange: (v: string) => void; folder?: string; accept?: "image" | "any" }) {
  const { uploadFiles } = useAdmin();
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState<number | null>(null);
  const [pick, setPick] = useState(false);
  const isImg = value && !/\.pdf($|\?)/i.test(value);

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(0);
    const res = await uploadFiles([files[0]], { folder, accept, onProgress: (_i, p) => setBusy(p) });
    setBusy(null);
    if (res[0]) onChange(res[0].url);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <div className="grid h-16 w-16 shrink-0 place-items-center overflow-hidden rounded-xl border border-line bg-surface text-muted">
          {value ? isImg ? <img src={thumb(value, 160)} alt="" className="h-full w-full object-cover" /> : <FileText /> : <ImageIcon size={20} />}
        </div>
        <div className="flex flex-1 flex-wrap gap-2">
          <input ref={input} type="file" hidden accept={accept === "image" ? "image/jpeg,image/png,image/webp,image/gif,image/avif" : "image/*,application/pdf"} onChange={(e) => { void onFiles(e.target.files); e.target.value = ""; }} />
          <button type="button" className="btn btn-secondary btn-sm" onClick={() => input.current?.click()} disabled={busy !== null}>
            {busy !== null ? <><Spinner className="!h-3.5 !w-3.5" /> {busy}%</> : <><Upload size={14} /> Upload</>}
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setPick(true)}><FolderOpen size={14} /> Library</button>
          {value && <button type="button" className="btn btn-ghost btn-sm" onClick={() => onChange("")}><X size={14} /> Remove</button>}
        </div>
      </div>
      <input className="input" placeholder="…or paste a URL" value={value} onChange={(e) => onChange(e.target.value)} />
      <MediaPicker open={pick} onClose={() => setPick(false)} onPick={onChange} kind={accept} />
    </div>
  );
}

/* ---------- Tech icon field ---------- */
export function TechIconField({ value, onChange, name }: { value: string; onChange: (v: string) => void; name: string }) {
  const { uploadFiles } = useAdmin();
  const input = useRef<HTMLInputElement>(null);
  const listId = useRef(uid("icons")).current;
  return (
    <div className="flex items-center gap-3">
      <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-line bg-white"><TechIcon icon={value} name={name || "?"} size={28} /></span>
      <div className="flex-1 space-y-2">
        <input className="input" list={listId} value={value} onChange={(e) => onChange(e.target.value)} placeholder="docker, aws, lucide:network or image URL" />
        <datalist id={listId}>
          {Object.keys(techLogos).map((k) => <option key={k} value={k} />)}
          {lucideNames.map((k) => <option key={k} value={`lucide:${k}`} />)}
        </datalist>
        <input ref={input} type="file" hidden accept="image/*" onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) { const r = await uploadFiles([f], { folder: "icons", accept: "image" }); if (r[0]) onChange(r[0].url); } }} />
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => input.current?.click()}><Upload size={13} /> Upload custom icon</button>
      </div>
    </div>
  );
}

/* ---------- Multi-image gallery with drag & drop ---------- */
export function GalleryField({
  value, onChange, folder, cover, onCover,
}: {
  value: GalleryImage[];
  onChange: (v: GalleryImage[]) => void;
  folder: string;
  cover?: string;
  onCover?: (url: string) => void;
}) {
  const { uploadFiles, confirm } = useAdmin();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [progress, setProgress] = useState<{ name: string; pct: number }[]>([]);
  const replace = useRef<number | null>(null);
  const replaceInput = useRef<HTMLInputElement>(null);
  const valueRef = useRef(value);
  valueRef.current = value;

  const add = async (files: File[]) => {
    if (!files.length) return;
    setProgress(files.map((f) => ({ name: f.name, pct: 0 })));
    const res = await uploadFiles(files, {
      folder, accept: "image",
      onProgress: (i, pct) => setProgress((p) => p.map((x, j) => (j === i ? { ...x, pct } : x))),
    });
    setProgress([]);
    if (res.length) {
      const imgs = res.map((a) => ({ id: uid("img"), url: a.url, caption: "", alt: a.title }));
      const next = [...valueRef.current, ...imgs];
      onChange(next);
      if (onCover && !cover) onCover(imgs[0].url);
    }
  };

  const swap = async (files: FileList | null) => {
    const idx = replace.current;
    if (!files?.[0] || idx === null) return;
    const res = await uploadFiles([files[0]], { folder, accept: "image" });
    if (res[0]) onChange(valueRef.current.map((im, i) => (i === idx ? { ...im, url: res[0].url } : im)));
    replace.current = null;
  };

  const update = (i: number, patch: Partial<GalleryImage>) => onChange(value.map((im, j) => (j === i ? { ...im, ...patch } : im)));
  const move = (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= value.length) return;
    const c = [...value];
    [c[i], c[j]] = [c[j], c[i]];
    onChange(c);
  };

  return (
    <div className="space-y-3">
      <div
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => { e.preventDefault(); setOver(false); void add(Array.from(e.dataTransfer.files)); }}
        onClick={() => input.current?.click()}
        className={cn("flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 border-dashed px-4 py-8 text-center transition", over ? "border-accent bg-accent/10" : "border-line bg-surface hover:border-accent/50")}
        role="button" tabIndex={0} onKeyDown={(e) => e.key === "Enter" && input.current?.click()}
      >
        <Upload className="text-accent" />
        <p className="text-sm font-medium text-fg">Drag & drop photos here, or click to browse</p>
        <p className="text-xs text-muted">JPEG, PNG, WebP, GIF, AVIF · up to 15 MB each · auto-compressed to WebP</p>
        <input ref={input} type="file" hidden multiple accept="image/jpeg,image/png,image/webp,image/gif,image/avif" onChange={(e) => { void add(Array.from(e.target.files ?? [])); e.target.value = ""; }} />
      </div>
      <input type="file" hidden accept="image/*" ref={replaceInput} onChange={(e) => { void swap(e.target.files); e.target.value = ""; }} />

      {progress.length > 0 && (
        <ul className="space-y-1.5">
          {progress.map((p, i) => (
            <li key={i} className="rounded-xl border border-line bg-surface p-2.5 text-xs">
              <div className="mb-1 flex justify-between text-muted"><span className="truncate">{p.name}</span><span>{p.pct}%</span></div>
              <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full bg-accent transition-all" style={{ width: `${p.pct}%` }} /></div>
            </li>
          ))}
        </ul>
      )}

      {value.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {value.map((im, i) => (
            <li key={im.id} className="overflow-hidden rounded-2xl border border-line bg-surface">
              <div className="relative">
                <img src={thumb(im.url, 500)} alt={im.alt} loading="lazy" className="aspect-[4/3] w-full object-cover" />
                {cover === im.url && <span className="absolute left-2 top-2 rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold text-[#04121a]">FEATURED</span>}
              </div>
              <div className="space-y-2 p-3">
                <input className="input !py-1.5 !text-xs" placeholder="Caption" value={im.caption} onChange={(e) => update(i, { caption: e.target.value })} />
                <input className="input !py-1.5 !text-xs" placeholder="Alt text (accessibility)" value={im.alt} onChange={(e) => update(i, { alt: e.target.value })} />
                <div className="flex flex-wrap items-center gap-1.5">
                  <button type="button" className="btn btn-ghost btn-sm !px-2" onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up"><ArrowUp size={13} /></button>
                  <button type="button" className="btn btn-ghost btn-sm !px-2" onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label="Move down"><ArrowDown size={13} /></button>
                  {onCover && <button type="button" className="btn btn-ghost btn-sm" onClick={() => onCover(im.url)} disabled={cover === im.url}>Feature</button>}
                  <button type="button" className="btn btn-ghost btn-sm" onClick={() => { replace.current = i; replaceInput.current?.click(); }}>Replace</button>
                  <button type="button" className="btn btn-danger btn-sm ml-auto !px-2" aria-label="Delete photo" onClick={async () => { if (await confirm({ title: "Remove this photo?", text: "It will be removed from this gallery. The file stays in the media library.", danger: true, confirmLabel: "Remove" })) onChange(value.filter((_, j) => j !== i)); }}><Trash2 size={13} /></button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted">{value.length} photo{value.length === 1 ? "" : "s"} · use the arrows to reorder.</p>
    </div>
  );
}
