import { STUDIO, publicWhatsApp, siteUrl } from "@/lib/config";
import { coupleRating, listCoupleWords } from "@/lib/couples";
import { getSettings } from "@/lib/settings";

/* Structured data (schema.org JSON-LD) that tells Google and AI search what each page is.
   Everything here must match what the page shows: no ratings, prices or reviews that aren't on the page.
   One Organization (`#org`) is described in full on the home pages and pointed to by id everywhere else. */

type Node = Record<string, unknown>;

export const orgId = () => `${siteUrl()}/#org`;
export const orgRef = () => ({ "@id": orgId() });

/** Full address for a path on the main site or the builder. External links stay as they are. */
export function abs(path: string, base = siteUrl()) {
  return /^https?:\/\//.test(path) ? path : `${base}${path.startsWith("/") ? "" : "/"}${path}`;
}

// Where couples come from: Kerala first, then the rest of India and the Malayali families abroad.
const AREAS = ["Kerala", "India", "United Arab Emirates", "United Kingdom", "United States", "Canada", "Australia"];

/** The business, in full. Name, logo and contact come from Admin → Settings where they can change. */
export function orgNode(extra: Node = {}): Node {
  const s = getSettings();
  const site = siteUrl();
  const phone = `+${publicWhatsApp()}`;
  const founders = (s.founder_name || "")
    .split(/\s*(?:&|\band\b|,)\s*/i)
    .map((n) => n.trim())
    .filter(Boolean)
    .map((name) => ({ "@type": "Person", name }));
  return {
    "@type": "Organization",
    "@id": orgId(),
    name: STUDIO,
    alternateName: "TWIC",
    url: `${site}/`,
    logo: { "@type": "ImageObject", url: `${site}/media/seal.webp`, width: 480, height: 480 },
    image: `${site}/og.jpg`,
    description: "Wedding invitation websites from Kerala, sent on WhatsApp: every function, maps, RSVP and your story in one link. Made by our team, or by the couple in our builder.",
    telephone: phone,
    email: s.support_email || undefined,
    address: { "@type": "PostalAddress", addressRegion: "Kerala", addressCountry: "IN" },
    areaServed: AREAS,
    founder: founders.length ? founders : undefined,
    sameAs: s.instagram_url ? [s.instagram_url] : undefined,
    contactPoint: {
      "@type": "ContactPoint",
      contactType: "customer service",
      telephone: phone,
      email: s.support_email || undefined,
      availableLanguage: ["English", "Malayalam"],
      areaServed: AREAS,
    },
    knowsAbout: ["Wedding invitation websites", "Digital wedding invitations", "Kerala weddings", "WhatsApp invitations", "RSVP"],
    ...extra,
  };
}

/** The site itself: gives Google the site name to show in results. One for the main site, one for the builder. */
export function websiteNode(url: string, lang = "en-IN"): Node {
  return { "@type": "WebSite", "@id": `${url}/#website`, url: `${url}/`, name: STUDIO, alternateName: "TWIC", publisher: orgRef(), inLanguage: lang };
}

/** Home › … › this page, matching the links people can see or follow. */
export function breadcrumbNode(items: [string, string][]): Node {
  return { "@type": "BreadcrumbList", itemListElement: items.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })) };
}

export function faqNode(pairs: readonly (readonly string[])[]): Node {
  return { "@type": "FAQPage", mainEntity: pairs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
}

/** The couples' words shown on a page, as reviews of the business. The overall rating only once three couples have
    given stars, the same rule the stars line follows. (Google doesn't show stars for reviews a business keeps on its
    own site; this is for describing the page, not for stars in results.) */
export function reviewsFor(limit = 24): Node {
  let words: ReturnType<typeof listCoupleWords> = [];
  let r: ReturnType<typeof coupleRating> | null = null;
  try {
    words = listCoupleWords("published").slice(0, limit);
    r = coupleRating();
  } catch {
    return {};
  }
  if (!words.length) return {};
  return {
    review: words.map((w) => ({
      "@type": "Review",
      author: { "@type": "Person", name: w.names },
      name: w.title || undefined,
      reviewBody: w.quote,
      reviewRating: w.stars ? { "@type": "Rating", ratingValue: w.stars, bestRating: 5, worstRating: 1 } : undefined,
    })),
    aggregateRating: r && r.rated >= 3 ? { "@type": "AggregateRating", ratingValue: Number(r.average.toFixed(1)), ratingCount: r.rated, bestRating: 5, worstRating: 1 } : undefined,
  };
}

/** Several nodes as one block, so they can point to each other by id. */
export function graph(...nodes: (Node | null | undefined | false)[]) {
  return { "@context": "https://schema.org", "@graph": nodes.filter(Boolean) };
}

/** The <script> tag. `<` is escaped so text from Admin can never close the tag. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
