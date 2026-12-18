import Link from "next/link";
import { cookies } from "next/headers";
import { FolderHeart, Gift, UserRound } from "lucide-react";
import { AccountMenu } from "@/components/builder/account-menu";
import { LocaleMenu } from "@/components/builder/locale-menu";
import { STUDIO, siteUrl } from "@/lib/config";
import { getT } from "@/lib/builder/locale";
import { me } from "@/lib/accounts";
import { GIFT_COOKIE, giftSeason, openedHere } from "@/lib/builder/gifts";

const nav = "text-[11.5px] font-medium tracking-[0.16em] uppercase whitespace-nowrap transition-colors hover:text-foreground";

export async function BuilderHeader({ base, active }: { base: string; active?: "designs" | "mine" }) {
  const [t, account, jar] = await Promise.all([getT(), me(), cookies()]);
  const season = giftSeason();
  const waiting = season && !openedHere(jar.get(GIFT_COOKIE)?.value).some((g) => g.day === season.today);
  const item = (href: string, label: string, on: boolean, className = "") => (
    <Link href={href} className={`px-2.5 py-2 ${nav} ${on ? "text-foreground" : "text-muted-foreground"} ${className}`}>
      {label}
    </Link>
  );
  return (
    <header className="bg-[#fbf8f3]/92 sticky top-0 z-30 border-b border-[#e9dfd3] backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-2 px-3 sm:px-6">
        <Link href={base || "/"} className="flex min-w-0 items-center gap-2" aria-label={STUDIO}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/opt/seal-96.webp" alt="" aria-hidden width={36} height={36} className="size-8 flex-none drop-shadow-[0_2px_3px_rgba(74,15,22,0.25)] sm:size-9" />
          <span className="heading truncate text-[15px] font-medium whitespace-nowrap max-[374px]:text-[13.5px] sm:text-[21px]">{STUDIO}</span>
        </Link>
        <nav aria-label="Builder" className="flex items-center">
          {item(`${base}/#designs`, t("nav_designs"), active === "designs", "max-lg:hidden")}
          {item(`${base}/mine`, t("nav_mine"), active === "mine", "max-lg:hidden")}
          <Link href={`${base}/mine`} aria-label={t("nav_mine")} className="text-muted-foreground hover:text-foreground p-2 lg:hidden">
            <FolderHeart className="size-[18px]" aria-hidden />
          </Link>
          {item(`${base}/#support`, t("nav_support"), false, "max-lg:hidden")}
          {/* the longer words of these languages would cut off our name */}
          {["de", "es", "fr", "pt", "it"].includes(t.lang) ? null : (
            <a href={siteUrl()} className={`text-muted-foreground px-2.5 py-2 max-xl:hidden ${nav}`}>
              {t("nav_custom")}
            </a>
          )}
          <a href={`${siteUrl()}/business`} className={`text-muted-foreground px-2.5 py-2 max-xl:hidden ${nav}`}>
            {t("nav_business")}
          </a>
          {season ? (
            <Link href={`${base}/gifts`} aria-label={t("nav_gifts")} title={t("nav_gifts")} className="text-primary relative p-2 transition-transform hover:-rotate-6">
              <Gift className="size-[19px]" strokeWidth={1.7} aria-hidden />
              {waiting ? <span className="absolute top-1 right-1 size-2 rounded-full bg-[#c8323c] ring-2 ring-[#fbf8f3]" aria-hidden /> : null}
            </Link>
          ) : null}
          <span className="mx-1 h-5 w-px bg-[#e2d6c8] max-sm:hidden" aria-hidden />
          <LocaleMenu />
          {account ? (
            <AccountMenu me={account} />
          ) : (
            <Link href={`${base}/login`} className="text-foreground ml-1 inline-flex h-9 items-center border border-[#cdbfb0] px-3.5 text-[11.5px] font-semibold tracking-[0.14em] whitespace-nowrap uppercase transition-colors hover:border-[#4A0F16] hover:bg-white max-md:hidden">
              {t("nav_login")}
            </Link>
          )}
          {account ? null : (
            <Link href={`${base}/login`} aria-label={t("nav_login")} className="text-muted-foreground hover:text-foreground p-2 md:hidden">
              <UserRound className="size-[18px]" aria-hidden />
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}

export async function BuilderFooter() {
  const t = await getT();
  return (
    <footer className="text-muted-foreground border-t border-[#e9dfd3] bg-[#fbf8f3] py-10 text-center text-sm">
      <p>
        {STUDIO} · <a href={siteUrl()} className="underline underline-offset-4">theweddinginviteco.xyz</a> ·{" "}
        <a href={`${siteUrl()}/privacy`} className="underline underline-offset-4">{t("privacy")}</a> ·{" "}
        <a href={`${siteUrl()}/terms`} className="underline underline-offset-4">{t("terms")}</a>
      </p>
      <p className="mt-3 text-xs opacity-80">
        <a href="https://db-ip.com" className="underline underline-offset-4" rel="noopener">IP Geolocation by DB-IP</a>
      </p>
    </footer>
  );
}
