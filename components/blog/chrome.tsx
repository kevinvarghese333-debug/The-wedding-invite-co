import { Logo } from "@/components/landing/art";
import { WhatsAppButton } from "@/components/landing/cta";
import { AUDIENCES } from "@/lib/audiences";
import { builderUrl, publicWhatsApp, STUDIO } from "@/lib/config";
import { whatsappHref } from "@/lib/whatsapp";

/* Header and footer for the blog pages, in the same style as the landing pages. */

export const blogWrap = "mx-auto w-full max-w-[1100px] px-[clamp(16px,5vw,40px)]";

export function blogChat() {
  return whatsappHref(publicWhatsApp(), "Hi! I read your blog and we'd love an invitation for our wedding. Our names are ");
}

export function BlogHeader({ origin, at = "/blog" }: { origin: string; at?: string }) {
  const links: [string, string][] = [
    ["/", "Home"],
    ["/work", "Our work"],
    [builderUrl(), "Make it yourself"],
    ["/business", "For business"],
    ["/blog", "Blog"],
    [`${builderUrl()}/login`, "Log in"],
  ];
  return (
    <header className="sticky top-0 z-40 border-b bg-[#F8F1EA]/90 backdrop-blur-md backdrop-saturate-150">
      <nav aria-label="Main" className={`${blogWrap} flex h-16 items-center justify-between gap-4`}>
        <div className="flex min-w-0 items-center gap-6">
          <a href="/" aria-label={`${STUDIO} home`} className="flex-none">
            <Logo name={STUDIO} />
          </a>
          <div className="hidden items-center gap-1 lg:flex">
            {links.map(([href, label]) => (
              <a
                key={href}
                href={href}
                aria-current={href === at ? "page" : undefined}
                className="text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground rounded-md px-3 py-1.5 text-sm font-medium aria-[current=page]:underline aria-[current=page]:underline-offset-8"
              >
                {label}
              </a>
            ))}
          </div>
        </div>
        <WhatsAppButton href={blogChat()} origin={`${origin}-header`} size="sm">
          <span><span className="max-sm:hidden">Chat on </span>WhatsApp</span>
        </WhatsAppButton>
      </nav>
    </header>
  );
}

export function BlogFooter() {
  return (
    <footer className="bg-card border-t py-8">
      <nav aria-label="Footer" className={`${blogWrap} text-muted-foreground flex flex-wrap justify-center gap-x-5 gap-y-2 text-[13px]`}>
        <a href="/" className="hover:text-foreground">Home</a>
        <a href="/work" className="hover:text-foreground">Our work</a>
        <a href="/business" className="hover:text-foreground">For business</a>
        <a href="/blog" className="hover:text-foreground">Blog</a>
        {AUDIENCES.map((x) => (
          <a key={x.slug} href={`/${x.slug}`} className="hover:text-foreground">{x.nav}</a>
        ))}
        <a href="/privacy" className="hover:text-foreground">Privacy</a>
        <a href="/terms" className="hover:text-foreground">Terms</a>
      </nav>
      <p className="text-muted-foreground mt-4 text-center text-[13px]">© {new Date().getFullYear()} {STUDIO} · Wedding invitation websites, made in Kerala.</p>
    </footer>
  );
}

export function BlogCta({ origin }: { origin: string }) {
  return (
    <aside className="bg-card mt-14 rounded-2xl border p-[clamp(20px,4vw,36px)] text-center">
      <p className="text-clay-ink text-xs tracking-[0.24em] uppercase">{STUDIO}</p>
      <h2 className="heading mt-3 text-[clamp(28px,4vw,40px)] leading-[1.08]">
        Put your wording into a <em className="text-clay-ink font-normal">wedding website.</em>
      </h2>
      <p className="text-muted-foreground mx-auto mt-3 max-w-[52ch] leading-relaxed">
        Every function with its time, church and map, guests replying in a tap, sent on WhatsApp. Try any design with your own names for free.
      </p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <a href={`${builderUrl()}/?from=${origin}`} className="inline-flex min-h-11 items-center rounded-full bg-[#6b1420] px-6 text-[15px] font-medium text-white hover:bg-[#55101a]">
          Get a free preview
        </a>
        <WhatsAppButton href={blogChat()} origin={origin} variant="outline" className="min-h-11 rounded-full px-6" />
      </div>
    </aside>
  );
}
