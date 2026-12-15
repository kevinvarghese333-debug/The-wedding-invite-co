import { listPosts } from "@/lib/blog";
import { siteUrl, STUDIO } from "@/lib/config";

/* RSS feed of the blog, so readers and aggregators can follow new posts. */

export const dynamic = "force-dynamic";

const x = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function GET() {
  const base = siteUrl();
  const posts = await listPosts();
  const items = posts
    .map((p) => {
      const url = `${base}/blog/${p.slug}`;
      const date = p.date ? `<pubDate>${new Date(`${p.date}T09:00:00+05:30`).toUTCString()}</pubDate>` : "";
      return `<item><title>${x(p.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid>${date}<description>${x(p.description)}</description></item>`;
    })
    .join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${x(`${STUDIO} Blog`)}</title><link>${base}/blog</link><atom:link href="${base}/blog/feed.xml" rel="self" type="application/rss+xml"/><description>Wedding invitation wording and planning for Kerala weddings.</description><language>en-in</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=600" } });
}
