/* eslint-disable @next/next/no-img-element */
import { Gallery } from "@/components/work/gallery";
import { SiteHeader } from "@/components/site-header";
import { STUDIO, builderUrl, publicWhatsApp, siteUrl } from "@/lib/config";
import { JsonLd, abs, breadcrumbNode, graph, orgRef } from "@/lib/schema";
import { listWorks, workCard } from "@/lib/works";

/* Our work: the page we share with new couples. Laid out like the Notion page it replaces: a wide photo, the church,
   a big title and the invitations on plain white. The list is edited in Admin → Our work. */
export const dynamic = "force-dynamic";

const DESCRIPTION = "Wedding invitation websites we've made. Open any of them, and if you like one, try building it yourself for free.";

export function generateMetadata() {
  return {
    title: "Our work", // the site adds " · The Wedding Invite Co."
    description: DESCRIPTION,
    alternates: { canonical: `${siteUrl()}/work` },
    openGraph: { title: `Our work · ${STUDIO}`, description: DESCRIPTION, url: `${siteUrl()}/work`, images: [{ url: "/work/og.jpg", width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" as const, title: `Our work · ${STUDIO}`, description: DESCRIPTION, images: ["/work/og.jpg"] },
  };
}

// The Notion cover photo (Unsplash), with its wall widened so the whole camera fits a wide screen.
const COVER = "h-[24vh] max-h-[300px] min-h-[170px] w-full bg-[#dcdae0] object-cover";

export default function WorkPage() {
  const works = listWorks("published").map(workCard).filter((w) => w !== null);
  const chat = `https://wa.me/${publicWhatsApp()}?text=`;
  const url = `${siteUrl()}/work`;
  const ld = graph(
    {
      "@type": "CollectionPage",
      "@id": url,
      url,
      name: `Our work · ${STUDIO}`,
      description: DESCRIPTION,
      isPartOf: { "@id": `${siteUrl()}/#website` },
      about: orgRef(),
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: works.length,
        itemListElement: works.map((w, i) => ({ "@type": "ListItem", position: i + 1, name: w.designName ? `${w.names} · ${w.designName}` : w.names, url: abs(w.src) })),
      },
    },
    breadcrumbNode([["Home", `${siteUrl()}/`], ["Our work", url]]),
  );
  return (
    <div className="min-h-dvh bg-white text-[#201a17]">
      <JsonLd data={ld} />
      <SiteHeader at="work" origin="work-header" chat={`${chat}${encodeURIComponent("Hi! I saw your work and I'd love to talk about our invitation.")}`} />
      <picture>
        <source media="(min-width: 640px)" srcSet="/work/cover.webp" />
        <img src="/work/cover-phone.webp" alt="" fetchPriority="high" className={COVER} />
      </picture>
      <main className="mx-auto w-full max-w-[1048px] px-6 pb-24">
        <p className="relative -mt-[38px] text-[68px] leading-none sm:-mt-[46px] sm:text-[78px]" aria-hidden>
          💒
        </p>
        <h1 className="mt-5 text-[clamp(34px,5vw,46px)] leading-[1.1] font-semibold tracking-[-0.025em] text-balance">
          <a href="/">{STUDIO}</a>
        </h1>
        <p className="mt-3 max-w-[56ch] text-[17px] leading-relaxed text-[#6f6763]">Invitations we&apos;ve made. Open any of them, and if you like one, you can try building it yourself for free.</p>
        <div className="mt-10 sm:mt-12">{works.length ? <Gallery works={works} chat={chat} /> : <p className="text-[17px]">New invitations are on their way here.</p>}</div>

        <section className="mt-20 border-t border-[#e9e5e1] pt-10 sm:mt-28">
          <h2 className="text-[clamp(26px,3.4vw,34px)] leading-[1.15] font-semibold tracking-[-0.02em] text-balance">Have something else in mind?</h2>
          <p className="mt-3 max-w-[56ch] text-[17px] leading-relaxed text-[#6f6763]">Every design can be tried for free, and we also make invitations from scratch.</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <a href={`${builderUrl()}/?ref=work`} className="inline-flex min-h-12 items-center rounded-full bg-[#6b1420] px-6 text-[15px] font-medium text-white hover:bg-[#55101a]">
              See all the designs
            </a>
            <a href={`${chat}${encodeURIComponent("Hi! I saw your work and I'd love to talk about our invitation.")}`} target="_blank" rel="noopener" className="inline-flex min-h-12 items-center rounded-full border border-[#d9d3ce] px-6 text-[15px] font-medium hover:bg-[#f4f2ef]">
              Message us on WhatsApp
            </a>
          </div>
        </section>
      </main>
    </div>
  );
}
