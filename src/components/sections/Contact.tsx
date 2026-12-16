import { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { AlertCircle, Check, CheckCircle2, Copy, Loader2, Mail, MapPin, Send } from "lucide-react";
import { Container, Reveal, SectionHeading } from "@/components/ui/primitives";
import { SocialIcon } from "@/lib/icons";
import { useContent } from "@/lib/content";
import { useSection } from "@/hooks/useSection";
import { api, errMsg } from "@/lib/api";
import { safeUrl } from "@/lib/utils";

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(80),
  email: z.string().trim().email("Enter a valid email address").max(120),
  subject: z.string().trim().min(3, "Subject is too short").max(120),
  message: z.string().trim().min(10, "Message should be at least 10 characters").max(3000),
  website: z.string().max(0).optional(), // honeypot
});
type FormData = z.infer<typeof schema>;

export function Contact() {
  const { content } = useContent();
  const cfg = useSection("contact");
  const startedAt = useRef(Date.now());
  const [status, setStatus] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<FormData>({ resolver: zodResolver(schema) });

  const email = content.profile.email;
  const linkedin = content.socials.find((s) => s.icon === "linkedin" && s.url);
  const github = content.socials.find((s) => s.icon === "github" && s.url);

  const onSubmit = async (data: FormData) => {
    setStatus(null);
    try {
      await api("/api/contact", { body: { ...data, elapsed: Date.now() - startedAt.current } });
      setStatus({ kind: "ok", text: "Thanks! Your message has been delivered — I'll get back to you soon." });
      reset();
      startedAt.current = Date.now();
    } catch (e) {
      setStatus({ kind: "err", text: errMsg(e) });
    }
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* ignore */
    }
  };

  const fieldCls = (k: keyof FormData) => `input ${errors[k] ? "!border-red-400/70" : ""}`;

  return (
    <section id="contact" className="section-y relative overflow-hidden">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[500px] w-[700px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/10 blur-[120px]" aria-hidden />
      <Container className="relative">
        <SectionHeading eyebrow={cfg.eyebrow} title={cfg.title} description={cfg.description} />
        <div className="grid gap-6 lg:grid-cols-[0.8fr_1.2fr]">
          <Reveal className="space-y-3">
            {email && (
              <div className="card flex items-center gap-4 p-4">
                <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent/10 text-accent"><Mail size={19} /></span>
                <div className="min-w-0 flex-1"><p className="text-xs text-muted">Email</p><a href={`mailto:${email}`} className="block truncate text-sm font-medium text-fg hover:text-accent">{email}</a></div>
                <button onClick={copy} className="grid h-9 w-9 place-items-center rounded-full border border-line text-muted hover:text-accent" aria-label="Copy email to clipboard">{copied ? <Check size={15} className="text-emerald-500" /> : <Copy size={15} />}</button>
              </div>
            )}
            {github && <a href={safeUrl(github.url)} target="_blank" rel="noopener noreferrer" className="card card-hover flex items-center gap-4 p-4"><span className="grid h-11 w-11 place-items-center rounded-xl bg-accent/10 text-accent"><SocialIcon name="github" size={19} /></span><div><p className="text-xs text-muted">GitHub</p><p className="text-sm font-medium text-fg">github.com/Yashwant377</p></div></a>}
            {linkedin && <a href={safeUrl(linkedin.url)} target="_blank" rel="noopener noreferrer" className="card card-hover flex items-center gap-4 p-4"><span className="grid h-11 w-11 place-items-center rounded-xl bg-accent/10 text-accent"><SocialIcon name="linkedin" size={19} /></span><div><p className="text-xs text-muted">LinkedIn</p><p className="text-sm font-medium text-fg">Connect with me</p></div></a>}
            <div className="card flex items-center gap-4 p-4"><span className="grid h-11 w-11 place-items-center rounded-xl bg-accent/10 text-accent"><MapPin size={19} /></span><div><p className="text-xs text-muted">Location</p><p className="text-sm font-medium text-fg">{content.profile.location}</p></div></div>
          </Reveal>

          <Reveal delay={0.1}>
            <form onSubmit={handleSubmit(onSubmit)} noValidate className="card space-y-4 p-6 sm:p-8" aria-label="Contact form">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="c-name" className="mb-1.5 block text-xs font-medium text-muted">Full name</label>
                  <input id="c-name" autoComplete="name" className={fieldCls("name")} placeholder="Jane Doe" {...register("name")} />
                  {errors.name && <p className="mt-1 text-xs text-red-400">{errors.name.message}</p>}
                </div>
                <div>
                  <label htmlFor="c-email" className="mb-1.5 block text-xs font-medium text-muted">Email</label>
                  <input id="c-email" type="email" autoComplete="email" className={fieldCls("email")} placeholder="jane@company.com" {...register("email")} />
                  {errors.email && <p className="mt-1 text-xs text-red-400">{errors.email.message}</p>}
                </div>
              </div>
              <div>
                <label htmlFor="c-subject" className="mb-1.5 block text-xs font-medium text-muted">Subject</label>
                <input id="c-subject" className={fieldCls("subject")} placeholder="Opportunity / question" {...register("subject")} />
                {errors.subject && <p className="mt-1 text-xs text-red-400">{errors.subject.message}</p>}
              </div>
              <div>
                <label htmlFor="c-message" className="mb-1.5 block text-xs font-medium text-muted">Message</label>
                <textarea id="c-message" rows={6} className={`${fieldCls("message")} resize-y`} placeholder="How can I help?" {...register("message")} />
                {errors.message && <p className="mt-1 text-xs text-red-400">{errors.message.message}</p>}
              </div>
              {/* honeypot — hidden from humans */}
              <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden>
                <label>Website<input tabIndex={-1} autoComplete="off" {...register("website")} /></label>
              </div>
              <button type="submit" disabled={isSubmitting} className="btn btn-primary w-full sm:w-auto">
                {isSubmitting ? <><Loader2 size={16} className="animate-spin" /> Sending…</> : <><Send size={16} /> Send message</>}
              </button>
              <div aria-live="polite">
                {status && (
                  <p className={`flex items-start gap-2 rounded-xl border px-3.5 py-3 text-sm ${status.kind === "ok" ? "border-emerald-400/30 bg-emerald-400/10 text-emerald-500" : "border-red-400/30 bg-red-400/10 text-red-400"}`}>
                    {status.kind === "ok" ? <CheckCircle2 size={17} className="mt-0.5 shrink-0" /> : <AlertCircle size={17} className="mt-0.5 shrink-0" />}
                    <span>{status.text}{status.kind === "err" && email && <> You can also email <a className="underline" href={`mailto:${email}`}>{email}</a>.</>}</span>
                  </p>
                )}
              </div>
            </form>
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
