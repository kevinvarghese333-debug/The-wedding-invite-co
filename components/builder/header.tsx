import Link from "next/link";
import { FolderHeart } from "lucide-react";
import { LocaleMenu } from "@/components/builder/locale-menu";
import { STUDIO, siteUrl } from "@/lib/config";
import { getT } from "@/lib/builder/locale";

const nav = "text-[11.5px] font-medium tracking-[0.16em] uppercase whitespace-nowrap transition-colors hover:text-foreground";

export async function BuilderHeader({ base, active }: { base: string; active?: "designs" | "mine" }) {
  const t = await getT();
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
          <span className="heading truncate text-[15px] font-medium whitespace-nowrap sm:text-[21px]">{STUDIO}</span>
        </Link>
        <nav aria-label="Builder" className="flex items-center">
          {item(`${base}/#designs`, t("nav_designs"), active === "designs", "max-lg:hidden")}
          {item(`${base}/mine`, t("nav_mine"), active === "mine", "max-sm:hidden")}
          <Link href={`${base}/mine`} aria-label={t("nav_mine")} className="text-muted-foreground hover:text-foreground p-2 sm:hidden">
            <FolderHeart className="size-[18px]" aria-hidden />
          </Link>
          {item(`${base}/#support`, t("nav_support"), false, "max-lg:hidden")}
          <a href={siteUrl()} className={`text-muted-foreground px-2.5 py-2 max-xl:hidden ${nav}`}>
            {t("nav_custom")}
          </a>
          <span className="mx-1 h-5 w-px bg-[#e2d6c8] max-sm:hidden" aria-hidden />
          <LocaleMenu />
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
        <a href={`${siteUrl()}/privacy`} className="underline underline-offset-4">{t("privacy")}</a>
      </p>
      <p className="mt-3 text-xs opacity-80">
        <a href="https://db-ip.com" className="underline underline-offset-4" rel="noopener">IP Geolocation by DB-IP</a>
      </p>
    </footer>
  );
}
