import type { Metadata } from "next";
import "@fontsource/cormorant-garamond/300.css";
import "@fontsource/cormorant-garamond/300-italic.css";
import { BaseProvider } from "@/components/builder/base";
import { getBase, getRoot } from "@/lib/builder/server";
import { builderUrl } from "@/lib/config";
import { getCurrency, getLang, indianTimeScript, pickedCurrency } from "@/lib/builder/locale";
import { tagWords, translator, words } from "@/lib/i18n/builder";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = translator(await getLang());
  const home = builderUrl();
  return {
    title: { default: t("meta_title"), template: "%s · The Wedding Invite Co." },
    description: t("hero_text"),
    // Every builder page gets the builder's own link preview, never the main site's one with its rupee price.
    // Pages with their own preview (home, a design, a gift code) still set it themselves.
    openGraph: {
      title: `${t("meta_title")} · The Wedding Invite Co.`,
      description: t("hero_text"),
      siteName: "The Wedding Invite Co.",
      type: "website",
      images: [{ url: `${home}/og.jpg`, width: 1200, height: 630, alt: "The Wedding Invite Co. wedding invitation website on a phone, sealed with the TWIC wax seal" }],
    },
    twitter: { card: "summary_large_image", title: `${t("meta_title")} · The Wedding Invite Co.`, description: t("hero_text"), images: [`${home}/og.jpg`] },
  };
}

export default async function BuildLayout({ children }: { children: React.ReactNode }) {
  const [base, root, lang, cur, picked] = await Promise.all([getBase(), getRoot(), getLang(), getCurrency(), pickedCurrency()]);
  return (
    <BaseProvider base={base} root={root} lang={lang} cur={cur} words={words(lang)} tags={tagWords(lang)}>
      {picked ? null : <script dangerouslySetInnerHTML={{ __html: indianTimeScript(cur) }} />}
      <div lang={lang}>{children}</div>
    </BaseProvider>
  );
}
