import { redirect } from "next/navigation";
import Link from "next/link";
import { LoginCard } from "@/components/builder/login-card";
import { getBase, getRoot } from "@/lib/builder/server";
import { getT } from "@/lib/builder/locale";
import { currentAccount, googleClientId } from "@/lib/accounts";
import { siteUrl, STUDIO } from "@/lib/config";

/** Only ever sends them on to a page of the builder. */
const inside = (to: string | undefined, root: string) => (to && /^\/(?![/\\])[\w\-/?=&#.%]*$/.test(to) && (!root || to === root || to.startsWith(`${root}/`)) && !/\/(login|signup)\b/.test(to) ? to : "");

export async function LoginPage({ signup, next, out }: { signup?: boolean; next?: string; out?: boolean }) {
  const [base, root, t] = await Promise.all([getBase(), getRoot(), getT()]);
  const to = inside(next, root) || `${base}/mine`;
  if (await currentAccount()) redirect(to);
  return (
    <div className="atelier flex min-h-dvh flex-col items-center justify-center bg-[#fdfcf8] px-4 py-10">
      <main className="rise w-full max-w-[440px] rounded-[6px] bg-white px-6 py-10 shadow-[0_2px_4px_rgba(74,15,22,0.04),0_18px_50px_rgba(74,15,22,0.10)] sm:px-10">
        <Link href={base || "/"} className="mx-auto grid w-fit justify-items-center gap-2.5" aria-label={STUDIO}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/media/opt/seal-160.webp" alt="" width={64} height={64} className="size-16 drop-shadow-[0_3px_5px_rgba(74,15,22,0.25)]" />
          <span className="heading text-xl font-medium">{STUDIO}</span>
        </Link>
        <h1 className="heading mt-6 text-center text-[34px] leading-tight">{t(signup ? "signup_title" : "login_title")}</h1>
        <p className="text-muted-foreground mt-1.5 mb-7 text-center text-[15px] text-pretty">{out ? t("logged_out") : t(signup ? "signup_text" : "login_text")}</p>
        <LoginCard key={signup ? "up" : "in"} signup={signup} clientId={googleClientId()} next={to} />
      </main>
      <p className="text-muted-foreground mt-6 max-w-[440px] text-center text-[13px] text-pretty">
        {t("login_privacy")}{" "}
        <a href={`${siteUrl()}/privacy`} className="underline underline-offset-4">
          {t("privacy")}
        </a>
      </p>
    </div>
  );
}
