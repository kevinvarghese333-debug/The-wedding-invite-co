import { findTemplate } from "@/lib/builder/templates";
import { renderDocument } from "@/lib/builder/render";
import { siteUrl } from "@/lib/config";
import { findDesign } from "@/lib/builder/designs";
import { renderStudio, startingConfig, studioSummary } from "@/lib/builder/studio";
import { designHtml } from "@/lib/builder/server";

const PREVIEW_BAR = "Preview · Only you can see this. Guests can open it once it's published.";
const SAMPLE_BAR = "Sample invitation · Use this design to make it yours.";

/** A design or template filled with its sample wording, as a whole page. Used by the gallery cards ("thumb"),
    "see it full screen" and /weddings/<slug> ("full"). Null when there is no such design. */
export function samplePage(id: string, full: boolean, palette?: string | null): string | null {
  const design = findDesign(id);
  if (design) {
    const c = startingConfig(design);
    const x = studioSummary(design, c);
    const names = [x.one, x.two].filter(Boolean).join(" & ");
    return renderStudio(design, designHtml(design.id), c, { mode: full ? "preview" : "thumb", title: `${design.name} · sample invitation`, description: `${names}: a sample of the ${design.name} design.` }).replace(PREVIEW_BAR, SAMPLE_BAR);
  }
  const t = findTemplate(id);
  if (!t) return null;
  const data = palette && t.palettes.some((p) => p.id === palette) ? { ...t.sample, style: { ...t.sample.style, palette } } : t.sample;
  return renderDocument(t, data, { mode: full ? "preview" : "thumb", musicSrc: "", siteUrl: siteUrl() }).replace(PREVIEW_BAR, SAMPLE_BAR);
}
