/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { BlogFooter, BlogHeader, blogWrap } from "@/components/blog/chrome";
import { blogImageUrl, formatDate, listPosts, readingMinutes } from "@/lib/blog";
import { siteUrl, STUDIO } from "@/lib/config";

// Rendered per request so canonical links use the live SITE_URL; posts come from the build (lib/blog).
export const dynamic = "force-dynamic";

const TITLE = "Kerala Wedding Invitation Wording and Ideas · The Wedding Invite Co. Blog";
const DESCRIPTION = "Invitation wording you can copy, guest lists, WhatsApp messages and planning guides for Kerala weddings, from the team behind The Wedding Invite Co.";

export async function generateMetadata(): Promise<Metadata> {
  const posts = await listPosts();
  const first = posts.find((p) => p.cover);
  const image = first ? `${siteUrl()}${blogImageUrl(first.slug, first.cover)}` : `${siteUrl()}/og.jpg?v=2`;
  return {
    title: { absolute: TITLE },
    description: DESCRIPTION,
    alternates: { canonical: `${siteUrl()}/blog`, types: { "application/rss+xml": `${siteUrl()}/blog/feed.xml` } },
    openGraph: { title: TITLE, description: DESCRIPTION, url: `${siteUrl()}/blog`, type: "website", images: [{ url: image, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image", title: TITLE, description: DESCRIPTION, images: [image] },
  };
}

export default async function BlogIndex() {
  const posts = await listPosts();
  const base = siteUrl();
  const ld = {
    "@context": "https://schema.org",
    "@type": "Blog",
    name: `${STUDIO} Blog`,
    url: `${base}/blog`,
    description: DESCRIPTION,
    publisher: { "@type": "Organization", "@id": `${base}/#org`, name: STUDIO, url: `${base}/`, logo: { "@type": "ImageObject", url: `${base}/media/seal.webp`, width: 480, height: 480 } },
    blogPost: posts.map((p) => ({ "@type": "BlogPosting", headline: p.title, url: `${base}/blog/${p.slug}`, datePublished: p.date, author: { "@type": "Person", name: p.author }, image: p.cover ? `${base}${blogImageUrl(p.slug, p.cover)}` : `${base}/og.jpg?v=2` })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <BlogHeader origin="blog" />
      <main className={`${blogWrap} pt-[clamp(40px,7vw,80px)] pb-24`}>
        <p className="text-clay-ink text-xs tracking-[0.26em] uppercase">The blog</p>
        <h1 className="heading mt-4 max-w-[820px] text-[clamp(38px,6vw,64px)] leading-[1.03]">
          Wording, guest lists and plans for <em className="text-clay-ink font-normal">Kerala weddings.</em>
        </h1>
        <p className="text-muted-foreground mt-4 max-w-[60ch] text-[17px] leading-relaxed">
          What we&apos;ve learned making invitations for Kerala families: what to write, who to invite to what, and how to send it.
        </p>

        {posts.length ? (
          <ul className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p) => (
              <li key={p.slug}>
                <a href={`/blog/${p.slug}`} className="group bg-card flex h-full flex-col overflow-hidden rounded-xl border transition-shadow hover:shadow-md">
                  {p.cover ? (
                    <img src={blogImageUrl(p.slug, p.cover)} alt={p.coverAlt} width={1200} height={630} className="aspect-[1200/630] w-full object-cover" />
                  ) : null}
                  <span className="flex flex-1 flex-col p-5">
                    <span className="heading text-[23px] leading-[1.15] group-hover:underline group-hover:underline-offset-4">{p.title}</span>
                    <span className="text-muted-foreground mt-2 line-clamp-3 flex-1 text-sm leading-relaxed">{p.description}</span>
                    <span className="text-muted-foreground mt-4 text-xs">
                      {formatDate(p.date)} · {readingMinutes(p.body)} min read
                    </span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-12 text-[17px]">The first posts are on their way.</p>
        )}
      </main>
      <BlogFooter />
    </>
  );
}
