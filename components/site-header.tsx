import Link from "next/link";
import { cookies } from "next/headers";
import { AccountFace } from "@/components/builder/account-menu";
import { Logo } from "@/components/landing/art";
import { WhatsAppButton } from "@/components/landing/cta";
import { LandOnHash } from "@/components/land-on-hash";
import { PhoneMenu } from "@/components/phone-menu";
import { me } from "@/lib/accounts";
import { builderUrl, siteUrl, STUDIO } from "@/lib/config";
import { translator } from "@/lib/i18n/builder";
import { DRAFTS_COOKIE } from "@/lib/drafts-cookie";

/* The bar at the top of every page, on the main site and in the builder: the same words, in the same order and the same
   place, so nothing moves or changes its name on the way from one page to another. Four links are enough. The blog, the
   questions, support and gift boxes have their place in the pages and the footers. */

export type At = "designs" | "work" | "packages" | "business";
type T = ReturnType<typeof translator>;

const item =
  "text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground rounded-md px-3 py-1.5 text-sm font-medium whitespace-nowrap aria-[current=page]:underline aria-[current=page]:decoration-[#6B1420] aria-[current=page]:decoration-2 aria-[current=page]:underline-offset-8";
const row = "text-foreground flex min-h-12 items-center border-b border-[#EAD9CD] text-[17px] font-medium aria-[current=page]:text-[#6B1420] aria-[current=page]:underline aria-[current=page]:underline-offset-4";
const LOGIN = "text-foreground inline-flex h-9 items-center rounded-md border border-[#cdbfb0] px-3.5 text-sm font-medium whitespace-nowrap transition-colors hover:border-[#4A0F16] hover:bg-white aria-[current=page]:border-[#4A0F16]";

export function SiteBar({
  t,
  at,
  home,
  main,
  builder,
  account,
  tools,
  phoneTools,
  long,
}: {
  t: T;
  at?: At | "mine" | "login";
  /** where our name leads */
  home: string;
  /** the main site's address, or "" on the main site */
  main: string;
  /** where builder links start */
  builder: string;
  /** what stands in the last place: a link, or their picture */
  account: { href: string; label: string; here?: boolean; face?: React.ReactNode };
  tools?: React.ReactNode;
  phoneTools?: React.ReactNode;
  /** languages with longer words change to the Menu button earlier */
  long?: boolean;
}) {
  const links: [At, string, string][] = [
    ["designs", `${builder}/#designs`, t("nav_designs")],
    ["work", `${main}/work`, t("nav_work")],
    ["packages", `${main}/#pricing`, t("nav_packages")],
    ["business", `${main}/business`, t("nav_business")],
  ];
  const each = (className: string) =>
    links.map(([id, href, label]) => {
      const p = { href, className, "aria-current": id === at ? ("page" as const) : undefined, children: label };
      return main && id === "designs" ? <Link key={id} {...p} /> : <a key={id} {...p} />;
    });
  const wide = long ? "hidden xl:flex" : "hidden lg:flex";
  return (
    <header className="site-bar sticky top-0 z-30 border-b bg-[#F8F1EA]/92 backdrop-blur-md backdrop-saturate-150">
      <LandOnHash />
      <nav aria-label="Main" className="mx-auto flex h-16 w-full max-w-[1240px] items-center justify-between gap-2 px-[clamp(16px,3vw,40px)]">
        <div className="flex min-w-0 items-center gap-5">
          <a href={home} aria-label={`${STUDIO} home`} className="flex-none">
            <Logo name={STUDIO} />
          </a>
          <div className={`${wide} items-center gap-1`}>{each(item)}</div>
        </div>
        <div className="flex flex-none items-center gap-1 lg:gap-2.5">
          {tools}
          <span className={account.face ? "flex" : wide}>
            {account.face ?? (
              <a href={account.href} aria-current={account.here ? "page" : undefined} className={LOGIN}>
                {account.label}
              </a>
            )}
          </span>
          <PhoneMenu label={t("nav_menu")} className={long ? "-mr-2.5 xl:hidden" : "-mr-2.5 lg:hidden"}>
            {each(row)}
            <a href={account.href} aria-current={account.here ? "page" : undefined} className={row}>
              {account.label}
            </a>
            {phoneTools}
          </PhoneMenu>
        </div>
      </nav>
    </header>
  );
}

/** The bar on the main site. Builder pages use BuilderHeader, which adds the currency and language. */
export async function SiteHeader({ at, origin, chat, home = "/" }: { at?: At; origin: string; chat: string; home?: string }) {
  const [account, jar] = await Promise.all([me(), cookies()]);
  const t = translator("en");
  const mine = !!account || jar.has(DRAFTS_COOKIE);
  const href = `${builderUrl()}/${mine ? "mine" : "login"}`;
  return (
    <SiteBar
      t={t}
      at={at}
      home={home}
      main=""
      builder={builderUrl()}
      account={{
        href,
        label: t(mine ? "nav_mine" : "nav_login"),
        face: account ? (
          <a href={href} aria-label={t("nav_mine")} className="grid size-10 place-items-center max-lg:hidden">
            <AccountFace me={account} size="size-8" />
          </a>
        ) : undefined,
      }}
      tools={
        <WhatsAppButton href={chat} origin={origin} size="sm" aria-label="Chat on WhatsApp">
          <span className="max-[379px]:hidden">
            <span className="max-sm:hidden">Chat on </span>WhatsApp
          </span>
        </WhatsAppButton>
      }
    />
  );
}
