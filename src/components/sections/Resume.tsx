import { useState } from "react";
import { Download, Eye, ExternalLink, FileText } from "lucide-react";
import { Button, Container, Reveal, SectionHeading } from "@/components/ui/primitives";
import { useContent } from "@/lib/content";
import { useSection } from "@/hooks/useSection";
import { fmtDate, safeUrl } from "@/lib/utils";

export function Resume() {
  const { content } = useContent();
  const cfg = useSection("resume");
  const r = content.resume;
  const [preview, setPreview] = useState(false);
  const url = safeUrl(r.url);

  return (
    <section id="resume" className="section-y">
      <Container>
        <SectionHeading eyebrow={cfg.eyebrow} title={cfg.title} description={cfg.description} />
        <Reveal className="card mx-auto max-w-3xl overflow-hidden p-6 sm:p-8">
          <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
            <div className="grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-gradient-to-br from-accent/20 to-accent2/20 text-accent"><FileText size={28} /></div>
            <div className="flex-1">
              <h3 className="font-display text-lg font-semibold text-fg">{content.profile.name} — Resume</h3>
              <p className="mt-1 text-sm text-muted">PDF · {r.updatedAt ? `Last updated ${fmtDate(r.updatedAt)}` : "Latest version"}</p>
            </div>
          </div>
          {url ? (
            <>
              <div className="mt-6 flex flex-wrap gap-3">
                {r.showDownload && <Button href={url} download icon={<Download size={16} />}>Download PDF</Button>}
                {r.showPreview && <Button variant="secondary" onClick={() => setPreview((v) => !v)} icon={<Eye size={16} />}>{preview ? "Hide preview" : "View resume"}</Button>}
                <Button href={url} external variant="ghost" icon={<ExternalLink size={16} />}>Open in new tab</Button>
              </div>
              {preview && r.showPreview && (
                <div className="mt-6 overflow-hidden rounded-2xl border border-line bg-white">
                  <iframe src={`${url}#view=FitH`} title="Resume preview" className="h-[70svh] min-h-[420px] w-full" loading="lazy" />
                  <p className="border-t border-line bg-bg2 p-3 text-center text-xs text-muted">Preview not showing on your device? <a className="text-accent underline" href={url} target="_blank" rel="noopener noreferrer">Open the PDF directly</a>.</p>
                </div>
              )}
            </>
          ) : (
            <p className="mt-6 text-sm text-muted">Resume is not available right now.</p>
          )}
        </Reveal>
      </Container>
    </section>
  );
}
