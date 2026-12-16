import { Link } from "react-router-dom";
import { ArrowLeft, Compass } from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { useSEO } from "@/hooks/useSEO";

export default function NotFound({ title = "404 — Page not found", text = "The page you're looking for has moved, been unpublished, or never existed." }: { title?: string; text?: string }) {
  useSEO({ title: "Page not found — Yashwant Kumar Mahto", description: text, noindex: true });
  return (
    <div className="relative grid min-h-[100svh] place-items-center overflow-hidden px-6 text-center">
      <div className="bg-grid absolute inset-0 opacity-50" aria-hidden />
      <div className="absolute left-1/2 top-1/3 h-72 w-72 -translate-x-1/2 rounded-full bg-accent/20 blur-[100px]" aria-hidden />
      <div className="relative max-w-md">
        <Logo size={64} className="mx-auto" />
        <p className="mt-8 font-mono text-sm text-accent">ERROR 404</p>
        <h1 className="mt-2 font-display text-3xl font-bold text-fg sm:text-4xl">{title}</h1>
        <p className="mt-4 text-muted">{text}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/" className="btn btn-primary"><ArrowLeft size={16} /> Back to home</Link>
          <Link to="/events" className="btn btn-secondary"><Compass size={16} /> Browse events</Link>
        </div>
      </div>
    </div>
  );
}
