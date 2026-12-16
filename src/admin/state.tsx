import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { api, ApiError, errMsg } from "@/lib/api";
import { mergeContent, useContent } from "@/lib/content";
import { uploadAsset, validateFile } from "@/lib/media";
import { Modal } from "@/components/ui/Modal";
import type { Content, ContentKey, MediaAsset } from "@/types";

export interface AdminUser {
  email: string;
  role: string;
  cloudinary: boolean;
  emailEnabled: boolean;
}
type Toast = { id: number; kind: "ok" | "err" | "info"; text: string };
type ConfirmOpts = { title: string; text?: string; confirmLabel?: string; danger?: boolean };

interface Ctx {
  user: AdminUser | null;
  ready: boolean;
  content: Content;
  meta: Record<string, { updatedAt: string; updatedBy: string | null }>;
  save: <K extends ContentKey>(key: K, data: Content[K], opts?: { quiet?: boolean }) => Promise<boolean>;
  toast: (kind: Toast["kind"], text: string) => void;
  confirm: (o: ConfirmOpts) => Promise<boolean>;
  uploadFiles: (files: File[], opts: { folder: string; accept?: "image" | "any"; onProgress?: (index: number, pct: number) => void }) => Promise<MediaAsset[]>;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
  setMedia: (m: MediaAsset[]) => void;
}

const AdminCtx = createContext<Ctx | null>(null);
export const useAdmin = () => {
  const c = useContext(AdminCtx);
  if (!c) throw new Error("useAdmin outside provider");
  return c;
};

export function AdminProvider({ children }: { children: ReactNode }) {
  const { reload } = useContent();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [ready, setReady] = useState(false);
  const [content, setContent] = useState<Content>(() => mergeContent(null));
  const [meta, setMeta] = useState<Ctx["meta"]>({});
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [dialog, setDialog] = useState<(ConfirmOpts & { resolve: (v: boolean) => void }) | null>(null);
  const tid = useRef(0);

  const toast = useCallback((kind: Toast["kind"], text: string) => {
    const id = ++tid.current;
    setToasts((t) => [...t, { id, kind, text }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "err" ? 6500 : 3500);
  }, []);

  const loadContent = useCallback(async () => {
    const res = await api<{ content: Partial<Content>; meta: Ctx["meta"] }>("/api/admin?action=content");
    setContent(mergeContent(res.content));
    setMeta(res.meta);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const me = await api<AdminUser>("/api/admin?action=me");
      setUser(me);
      await loadContent();
    } catch (e) {
      setUser(null);
      if (!(e instanceof ApiError && e.status === 401)) console.warn(errMsg(e));
    } finally {
      setReady(true);
    }
  }, [loadContent]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const save: Ctx["save"] = useCallback(
    async (key, data, opts) => {
      try {
        const res = await api<{ data: Content[typeof key] }>("/api/admin?action=save", { body: { key, data } });
        setContent((c) => ({ ...c, [key]: res.data }));
        setMeta((m) => ({ ...m, [key]: { updatedAt: new Date().toISOString(), updatedBy: user?.email ?? null } }));
        if (!opts?.quiet) toast("ok", "Saved successfully");
        void reload(); // refresh the public site data
        return true;
      } catch (e) {
        toast("err", errMsg(e));
        return false;
      }
    },
    [toast, user?.email, reload],
  );

  const confirm = useCallback((o: ConfirmOpts) => new Promise<boolean>((resolve) => setDialog({ ...o, resolve })), []);

  const uploadFiles: Ctx["uploadFiles"] = useCallback(
    async (files, opts) => {
      if (!user?.cloudinary) {
        toast("err", "Image storage (Cloudinary) is not configured on the server yet — see README. You can still paste an image URL.");
        return [];
      }
      const results: MediaAsset[] = [];
      let next = 0;
      const worker = async () => {
        while (next < files.length) {
          const i = next++;
          const f = files[i];
          const invalid = validateFile(f, opts.accept ?? "any");
          if (invalid) {
            toast("err", invalid);
            continue;
          }
          try {
            const a = await uploadAsset(f, { folder: opts.folder, onProgress: (p) => opts.onProgress?.(i, p) });
            results.push(a);
            setContent((c) => ({ ...c, media: [a, ...c.media] }));
          } catch (e) {
            toast("err", `${f.name}: ${errMsg(e)}`);
          }
        }
      };
      await Promise.all([worker(), worker(), worker()]);
      return results;
    },
    [user?.cloudinary, toast],
  );

  const login = useCallback(async (email: string, password: string) => {
    await api("/api/admin?action=login", { body: { email, password } });
    await refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    try {
      await api("/api/admin?action=logout", { body: {} });
    } finally {
      setUser(null);
    }
  }, []);

  const setMedia = useCallback((media: MediaAsset[]) => setContent((c) => ({ ...c, media })), []);

  const value = useMemo(
    () => ({ user, ready, content, meta, save, toast, confirm, uploadFiles, login, logout, refresh, setMedia }),
    [user, ready, content, meta, save, toast, confirm, uploadFiles, login, logout, refresh, setMedia],
  );

  return (
    <AdminCtx.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-4 right-4 z-[120] flex w-[min(92vw,380px)] flex-col gap-2" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`pointer-events-auto flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-sm shadow-2xl backdrop-blur-xl ${t.kind === "ok" ? "border-emerald-400/30 bg-emerald-500/15 text-emerald-400" : t.kind === "err" ? "border-red-400/30 bg-red-500/15 text-red-400" : "border-line bg-bg2/90 text-fg"}`}>
            {t.kind === "ok" ? <CheckCircle2 size={17} className="mt-0.5 shrink-0" /> : t.kind === "err" ? <AlertTriangle size={17} className="mt-0.5 shrink-0" /> : <Info size={17} className="mt-0.5 shrink-0" />}
            <span className="flex-1">{t.text}</span>
            <button onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))} aria-label="Dismiss"><X size={14} /></button>
          </div>
        ))}
      </div>
      <Modal
        open={!!dialog}
        onClose={() => { dialog?.resolve(false); setDialog(null); }}
        title={dialog?.title}
        footer={
          <>
            <button className="btn btn-ghost" onClick={() => { dialog?.resolve(false); setDialog(null); }}>Cancel</button>
            <button className={`btn ${dialog?.danger ? "btn-danger" : "btn-primary"}`} onClick={() => { dialog?.resolve(true); setDialog(null); }}>{dialog?.confirmLabel ?? "Confirm"}</button>
          </>
        }
      >
        <p className="text-sm text-muted">{dialog?.text}</p>
      </Modal>
    </AdminCtx.Provider>
  );
}
