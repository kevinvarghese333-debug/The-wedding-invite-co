import { getSite } from "@/lib/builder/sites";
import { canEdit, familyOk, liveUrl, renderSite } from "@/lib/builder/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* The couple's private full-screen preview of their draft. Only the owner (or the studio) can open it, and their
   families with the look-only link the couple sent them. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const site = getSite(id);
  const q = new URL(req.url).searchParams;
  const look = !!site && familyOk(site, q.get("look"));
  // Once it's published, the family's link opens the real one.
  if (look && site.paid_at && site.slug) return Response.redirect(liveUrl(site.slug), 302);
  if (!site || (!look && !(await canEdit(site))))
    return new Response(
      `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Private preview</title><body style="font-family:system-ui,sans-serif;background:#f8f1ea;color:#3a0d12;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:24px"><div><h1 style="font-family:Georgia,serif;font-weight:normal">This preview is private</h1><p>Only the couple who made it can open it, from their own phone or edit link.</p></div></body>`,
      { status: 403, headers: { "Content-Type": "text/html; charset=utf-8" } }
    );
  const thumb = q.get("thumb") === "1";
  let html = renderSite(site, thumb ? "thumb" : "preview");
  if (look) html = html.replace("Only you can see this. Guests can open it once it's published.", "Shared with family. Guests can open it once it's published.");
  return new Response(html, {
    headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex, nofollow" },
  });
}
