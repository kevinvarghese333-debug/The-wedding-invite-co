import { samplePage } from "@/lib/builder/sample-page";
import { siteUrl } from "@/lib/config";
import { listWorks } from "@/lib/works";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* /weddings/<slug>: one invitation from Our work, opened on its own. A couple's live invitation is forwarded to;
   one shown through its design opens that design's full sample here. The list is edited in Admin → Our work. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const w = listWorks("published").find((x) => x.slug === slug);
  if (w?.link) return Response.redirect(new URL(w.link, siteUrl()).toString(), 302);
  const html = w?.design ? samplePage(w.design, true) : null;
  if (html === null) return Response.redirect(`${siteUrl()}/weddings`, 302);
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=600", "X-Robots-Tag": "noindex" } });
}
