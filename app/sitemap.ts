import type { MetadataRoute } from "next";
import { AUDIENCES } from "@/lib/audiences";
import { builderUrl, siteUrl } from "@/lib/config";
import { DESIGNS } from "@/lib/builder/designs";
import { TEMPLATES } from "@/lib/builder/templates";
import { giftSeason } from "@/lib/builder/gifts";
import { listPosts } from "@/lib/blog";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const now = new Date();
  const posts = await listPosts();
  return [
    { url: `${base}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/work`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/business`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    ...AUDIENCES.map((a) => ({ url: `${base}/${a.slug}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.8 })),
    { url: `${builderUrl()}/`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    ...(giftSeason() ? [{ url: `${builderUrl()}/gifts`, lastModified: now, changeFrequency: "daily" as const, priority: 0.8 }] : []),
    ...[...DESIGNS, ...TEMPLATES].map((d) => ({ url: `${builderUrl()}/d/${d.id}`, lastModified: now, changeFrequency: "monthly" as const, priority: 0.7 })),
    { url: `${base}/blog`, lastModified: posts[0]?.updated ? new Date(posts[0].updated) : now, changeFrequency: "weekly", priority: 0.8 },
    ...posts.map((p) => ({ url: `${base}/blog/${p.slug}`, lastModified: p.updated ? new Date(p.updated) : now, changeFrequency: "monthly" as const, priority: 0.7 })),
    { url: `${base}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.2 },
  ];
}
