import type { Metadata } from "next";
import "@fontsource/cormorant-garamond/300.css";
import "@fontsource/cormorant-garamond/300-italic.css";
import { BaseProvider } from "@/components/builder/base";
import { getBase, getRoot } from "@/lib/builder/server";
import { getCurrency, getLang } from "@/lib/builder/locale";
import { tagWords, translator, words } from "@/lib/i18n/builder";

export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const t = translator(await getLang());
  return {
    title: { default: t("meta_title"), template: "%s · The Wedding Invite Co." },
    description: t("hero_text"),
  };
}

export default async function BuildLayout({ children }: { children: React.ReactNode }) {
  const [base, root, lang, cur] = await Promise.all([getBase(), getRoot(), getLang(), getCurrency()]);
  return (
    <BaseProvider base={base} root={root} lang={lang} cur={cur} words={words(lang)} tags={tagWords(lang)}>
      <div lang={lang}>{children}</div>
    </BaseProvider>
  );
}
