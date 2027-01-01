import { samplePage } from "@/lib/builder/sample-page";

export const runtime = "nodejs";

/* A template filled with its sample wording, for the gallery cards and "see it full screen". */
export async function GET(req: Request, { params }: { params: Promise<{ template: string }> }) {
  const { template } = await params;
  const u = new URL(req.url);
  const html = samplePage(template, u.searchParams.get("full") === "1", u.searchParams.get("p"));
  if (html === null) return new Response("Not found", { status: 404 });
  return new Response(html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "public, max-age=600", "X-Robots-Tag": "noindex" } });
}
