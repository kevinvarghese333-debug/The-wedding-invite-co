/* eslint-disable @next/next/no-img-element */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogCta, BlogFooter, BlogHeader, blogChat } from "@/components/blog/chrome";
import { blogImageUrl, formatDate, getPost, listPosts, readingMinutes } from "@/lib/blog";
import { faqPairs, renderMarkdown } from "@/lib/markdown";
import { builderUrl, siteUrl, STUDIO } from "@/lib/config";

// Rendered per request so canonical links use the live SITE_URL; posts come from the build (lib/blog).
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await getPost((await params).slug);
  if (!post) return {};
  const url = `${siteUrl()}/blog/${post.slug}`;
  const image = post.cover ? `${siteUrl()}${blogImageUrl(post.slug, post.cover)}` : `${siteUrl()}/og.jpg?v=2`;
  return {
    title: { absolute: post.title },
    description: post.description,
    keywords: post.keywords,
    authors: [{ name: post.author }],
    alternates: { canonical: url },
    openGraph: {
      type: "article",
      title: post.title,
      description: post.description,
      url,
      siteName: STUDIO,
      locale: "en_IN",
      publishedTime: post.date || undefined,
      modifiedTime: post.updated || undefined,
      authors: [post.author],
      images: [{ url: image, width: 1200, height: 630, alt: post.coverAlt }],
    },
    twitter: { card: "summary_large_image", title: post.title, description: post.description, images: [image] },
  };
}

function hosts() {
  const list = [siteUrl(), builderUrl()].map((u) => {
    try {
      return new URL(u).hostname.replace(/^build\./, "").toLowerCase();
    } catch {
      return "";
    }
  });
  return [...new Set(list.filter(Boolean))];
}

export default async function BlogPostPage({ params }: Props) {
  const post = await getPost((await params).slug);
  if (!post) notFound();
  const base = siteUrl();
  const url = `${base}/blog/${post.slug}`;
  const html = renderMarkdown(post.body, {
    image: (src) => (/^[a-z0-9-]+\.(?:jpg|jpeg|png|webp)$/.test(src) ? blogImageUrl(post.slug, src) : null),
    siteHosts: hosts(),
  });
  const faq = faqPairs(post.body);
  const others = (await listPosts()).filter((p) => p.slug !== post.slug).slice(0, 3);

  const ld: object[] = [
    {
      "@context": "https://schema.org",
      "@type": "BlogPosting",
      headline: post.title,
      description: post.description,
      image: [post.cover ? `${base}${blogImageUrl(post.slug, post.cover)}` : `${base}/og.jpg?v=2`],
      datePublished: post.date || undefined,
      dateModified: post.updated || post.date || undefined,
      author: { "@type": "Person", name: post.author },
      publisher: { "@type": "Organization", "@id": `${base}/#org`, name: STUDIO, url: `${base}/`, logo: { "@type": "ImageObject", url: `${base}/media/seal.webp`, width: 480, height: 480 } },
      mainEntityOfPage: { "@type": "WebPage", "@id": url },
      keywords: post.keywords.join(", ") || undefined,
      inLanguage: "en-IN",
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: `${base}/` },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${base}/blog` },
        { "@type": "ListItem", position: 3, name: post.title, item: url },
      ],
    },
  ];
  if (faq.length) {
    ld.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
    });
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ld).replace(/</g, "\\u003c") }} />
      <BlogHeader origin={`blog-${post.slug}`} chat={blogChat(post.audience)} />
      <main className="mx-auto w-full max-w-[760px] px-[clamp(16px,5vw,40px)] pt-[clamp(28px,5vw,56px)] pb-24">
        <nav aria-label="Breadcrumb" className="text-muted-foreground text-sm">
          <a href="/" className="hover:text-foreground">Home</a>
          <span aria-hidden> / </span>
          <a href="/blog" className="hover:text-foreground">Blog</a>
        </nav>
        <article>
          <h1 className="heading mt-5 text-[clamp(34px,5.4vw,54px)] leading-[1.05] text-balance">{post.title}</h1>
          <p className="text-muted-foreground mt-4 text-sm">
            {post.author}
            {post.date ? <> · <time dateTime={post.date}>{formatDate(post.date)}</time></> : null} · {readingMinutes(post.body)} min read
          </p>
          {post.cover ? (
            <img
              src={blogImageUrl(post.slug, post.cover)}
              alt={post.coverAlt}
              width={1200}
              height={630}
              fetchPriority="high"
              className="mt-8 aspect-[1200/630] w-full rounded-xl border object-cover"
            />
          ) : null}
          <div className="blog-prose mt-10" dangerouslySetInnerHTML={{ __html: html }} />
        </article>

        <BlogCta origin={`blog-${post.slug}`} audience={post.audience} />

        {others.length ? (
          <section className="mt-16">
            <h2 className="heading text-[28px]">More from the blog</h2>
            <ul className="mt-5 grid gap-4">
              {others.map((p) => (
                <li key={p.slug}>
                  <a href={`/blog/${p.slug}`} className="hover:text-clay-ink font-medium underline underline-offset-4">{p.title}</a>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
      </main>
      <BlogFooter />
    </>
  );
}
