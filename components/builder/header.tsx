import Link from "next/link";
import { AccountMenu } from "@/components/builder/account-menu";
import { LocaleMenu } from "@/components/builder/locale-menu";
import { SiteBar } from "@/components/site-header";
import { STUDIO, siteUrl } from "@/lib/config";
import { getT } from "@/lib/builder/locale";
import { cookieSiteIds, getBase } from "@/lib/builder/server";
import { me } from "@/lib/accounts";

/** The same bar as on the main site (components/site-header.tsx), with the currency and language in place of WhatsApp. */
export async function BuilderHeader({ base, active }: { base: string; active?: "designs" | "build" | "mine" | "login" }) {
  const [t, account, saved] = await Promise.all([getT(), me(), cookieSiteIds()]);
  const mine = !!account || saved.length > 0;
  const long = t.lang !== "en";
  return (
    <SiteBar
      t={t}
      at={active}
      long={long}
      // the main site is in English only, so other languages stay in the builder
      home={long ? `${base}/` : `${siteUrl()}/`}
      main={siteUrl()}
      builder={base}
      account={{
        href: `${base}/${mine ? "mine" : "login"}`,
        label: t(mine ? "nav_mine" : "nav_login"),
        here: active === (mine ? "mine" : "login"),
        face: account ? <AccountMenu me={account} /> : undefined,
      }}
      tools={
        <div className={long ? "max-xl:hidden" : "max-lg:hidden"}>
          <LocaleMenu />
        </div>
      }
      phoneTools={<LocaleMenu stacked />}
    />
  );
}

export async function BuilderFooter() {
  const [t, base] = await Promise.all([getT(), getBase()]);
  return (
    <footer className="text-muted-foreground border-t border-[#e9dfd3] bg-[#fbf8f3] py-10 text-center text-sm">
      <p>
        {STUDIO} · <a href={siteUrl()} className="underline underline-offset-4">theweddinginviteco.xyz</a> ·{" "}
        <a href={`${siteUrl()}/work`} className="underline underline-offset-4">{t("nav_work")}</a> ·{" "}
        <Link href={`${base}/mine`} className="underline underline-offset-4">{t("nav_mine")}</Link> ·{" "}
        <Link href={`${base}/#support`} className="underline underline-offset-4">{t("nav_support")}</Link> ·{" "}
        <a href={`${siteUrl()}/privacy`} className="underline underline-offset-4">{t("privacy")}</a> ·{" "}
        <a href={`${siteUrl()}/terms`} className="underline underline-offset-4">{t("terms")}</a>
      </p>
      <p className="mt-3 text-xs">
        <a href="https://db-ip.com" className="underline underline-offset-4" rel="noopener">IP Geolocation by DB-IP</a>
      </p>
    </footer>
  );
}
