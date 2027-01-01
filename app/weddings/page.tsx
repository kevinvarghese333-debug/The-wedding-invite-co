/* eslint-disable @next/next/no-img-element */
import { Stills } from "@/components/work/gallery";
import { SiteHeader } from "@/components/site-header";
import { STUDIO, publicWhatsApp, siteUrl } from "@/lib/config";
import { JsonLd, breadcrumbNode, graph, orgRef } from "@/lib/schema";
import { cn } from "@/lib/utils";
import { listWorks, workCard } from "@/lib/works";

/* Our weddings: the same invitations as /work, for sharing when someone only wants to look. Each card opens that
   couple's own invitation in a new tab (through /weddings/<slug>), with no builder in between. Same list as /work,
   edited in Admin → Our work. */
export const dynamic = "force-dynamic";

const DESCRIPTION = "Wedding invitation websites we've made. Tap any of them to open the couple's invitation.";
const OG = "/weddings/og.jpg?v=2";

export function generateMetadata() {
  return {
    title: "Our weddings", // the site adds " · The Wedding Invite Co."
    description: DESCRIPTION,
    alternates: { canonical: `${siteUrl()}/weddings` },
    openGraph: { title: `Our weddings · ${STUDIO}`, description: DESCRIPTION, url: `${siteUrl()}/weddings`, images: [{ url: OG, width: 1200, height: 630 }] },
    twitter: { card: "summary_large_image" as const, title: `Our weddings · ${STUDIO}`, description: DESCRIPTION, images: [OG] },
  };
}

const COVER = "h-[24vh] max-h-[300px] min-h-[170px] w-full bg-[#dcdae0] object-cover";
const FOCUS = "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#6b1420]";

export default function WeddingsPage() {
  const works = listWorks("published").map(workCard).filter((w) => w !== null);
  const chat = `https://wa.me/${publicWhatsApp()}?text=${encodeURIComponent("Hi! I saw your weddings page and I'd love to talk about our invitation.")}`;
  const url = `${siteUrl()}/weddings`;
  const ld = graph(
    {
      "@type": "CollectionPage",
      "@id": url,
      url,
      name: `Our weddings · ${STUDIO}`,
      description: DESCRIPTION,
      isPartOf: { "@id": `${siteUrl()}/#website` },
      about: orgRef(),
      mainEntity: {
        "@type": "ItemList",
        numberOfItems: works.length,
        itemListElement: works.map((w, i) => ({ "@type": "ListItem", position: i + 1, name: w.names, url: `${url}/${w.slug}` })),
      },
    },
    breadcrumbNode([["Home", `${siteUrl()}/`], ["Our weddings", url]]),
  );
  return (
    <div className="min-h-dvh bg-white text-[#201a17]">
      <JsonLd data={ld} />
      <SiteHeader origin="weddings-header" chat={chat} />
      <picture>
        <source media="(min-width: 640px)" srcSet="/work/cover.webp" />
        <img src="/work/cover-phone.webp" alt="" fetchPriority="high" className={COVER} />
      </picture>
      <main className="mx-auto w-full max-w-[1048px] px-6 pb-24">
        <img src="/media/seal.webp" alt="" width={96} height={96} className="relative -mt-[48px] size-[88px] drop-shadow-[0_6px_14px_rgba(58,13,18,0.28)] sm:-mt-[52px] sm:size-[96px]" />
        <h1 className="mt-5 text-[clamp(34px,5vw,46px)] leading-[1.1] font-semibold tracking-[-0.025em] text-balance">Our weddings</h1>
        <p className="mt-3 max-w-[56ch] text-[17px] leading-relaxed text-[#6f6763]">Invitations we&apos;ve made for couples. Tap any of them to open the whole invitation, just as their guests saw it.</p>

        {works.length ? (
          <ul className="mt-10 grid grid-flow-row-dense gap-x-[min(9.5vw,96px)] gap-y-12 sm:mt-12 sm:grid-cols-[repeat(2,minmax(0,1fr))] sm:gap-y-16">
            {works.map((w, i) => {
              const href = `/weddings/${w.slug}`;
              return (
                <li key={w.slug} id={w.slug} className={cn("scroll-mt-8", w.wide && "sm:col-span-2")}>
                  <a href={href} target="_blank" rel="noopener" className={cn("group relative block overflow-hidden rounded-[6px] bg-[#f4f2ef]", FOCUS, w.wide ? "aspect-[390/760] sm:aspect-[16/10]" : "aspect-[390/760]")} aria-label={`Open ${w.names}'s invitation`}>
                    <Stills w={w} eager={i < 3} />
                    <span className="pointer-events-none absolute inset-0 grid place-items-center bg-[#201a17]/0 transition-colors duration-300 group-hover:bg-[#201a17]/20 group-focus-visible:bg-[#201a17]/20" aria-hidden>
                      <span className="scale-95 rounded-full bg-white px-6 py-3 text-[15px] font-medium text-[#201a17] opacity-0 shadow-[0_4px_14px_rgba(0,0,0,0.2)] transition-[opacity,transform] duration-300 ease-out group-hover:scale-100 group-hover:opacity-100 group-focus-visible:scale-100 group-focus-visible:opacity-100">Open it</span>
                    </span>
                  </a>
                  <h2 className="mt-4 text-[17px] leading-snug font-semibold">{w.names}</h2>
                  {w.note ? <p className="mt-0.5 text-[15px] leading-snug text-[#6f6763]">{w.note}</p> : null}
                  <a href={href} target="_blank" rel="noopener" className={cn("mt-1 inline-flex min-h-11 items-center text-[15px] font-medium text-[#6b1420] underline decoration-[#6b1420]/35 underline-offset-4 hover:decoration-[#6b1420]", FOCUS)}>
                    Open their invitation
                  </a>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="mt-10 text-[17px]">New invitations are on their way here.</p>
        )}

        <section className="mt-20 border-t border-[#e9e5e1] pt-10 sm:mt-28">
          <h2 className="text-[clamp(26px,3.4vw,34px)] leading-[1.15] font-semibold tracking-[-0.02em] text-balance">Want one for your wedding?</h2>
          <p className="mt-3 max-w-[56ch] text-[17px] leading-relaxed text-[#6f6763]">Tell us about your day and we&apos;ll help you pick a design, or make one from scratch.</p>
          <a href={chat} target="_blank" rel="noopener" className={cn("mt-6 inline-flex min-h-12 items-center rounded-full bg-[#6b1420] px-6 text-[15px] font-medium text-white hover:bg-[#55101a]", FOCUS)}>
            Message us on WhatsApp
          </a>
        </section>
      </main>
    </div>
  );
}
