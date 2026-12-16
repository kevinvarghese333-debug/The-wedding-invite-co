import { clean, emailOk, json } from "@/lib/builder/api";
import { ownPage, refused, wordsFor } from "@/lib/builder/account-api";
import { clientIp } from "@/lib/builder/server";
import { newCode } from "@/lib/accounts";
import { sendMailTo, simpleEmail } from "@/lib/notify";
import { rateLimited } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* Emails a 6-digit code. A code, not a link: on a phone a link in an email opens in the mail app's own browser,
   where they'd be logged in to the wrong place. */
export async function POST(req: Request) {
  const b = await ownPage(req);
  if (!b) return refused();
  const email = clean(b.email, 120).toLowerCase();
  if (!emailOk(email)) return json({ ok: false, error: "email" }, 422);
  const hour = 60 * 60_000;
  if (rateLimited(`code-ip:${clientIp(req)}`, 12, hour) || rateLimited(`code:${email}`, 4, hour) || rateLimited(`code-day:${email}`, 10, 24 * hour)) return json({ ok: false, error: "wait" }, 429);
  const code = newCode(email);
  const t = await wordsFor(b.lang);
  const lines = [t("mail_text"), t("mail_ignore")];
  const sent = await sendMailTo(email, t("mail_subject", { code }), [code, ...lines].join("\n\n"), simpleEmail(code, lines));
  if (sent !== "sent") {
    if (process.env.NODE_ENV !== "production") {
      console.log(`[login] email isn't set up here. Code for ${email}: ${code}`);
      return json({ ok: true });
    }
    console.warn("[login] code not emailed:", sent);
    return json({ ok: false, error: "send" }, 502);
  }
  return json({ ok: true });
}
