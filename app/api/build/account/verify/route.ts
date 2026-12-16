import { clean, emailOk, json } from "@/lib/builder/api";
import { ownPage, refused, welcome } from "@/lib/builder/account-api";
import { clientIp } from "@/lib/builder/server";
import { accountForEmail, checkCode } from "@/lib/accounts";
import { rateLimited } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const b = await ownPage(req);
  if (!b) return refused();
  const email = clean(b.email, 120).toLowerCase();
  const code = clean(b.code, 12).replace(/\D/g, "");
  if (!emailOk(email)) return json({ ok: false, error: "email" }, 422);
  if (rateLimited(`verify:${clientIp(req)}`, 30, 15 * 60_000)) return json({ ok: false, error: "wait" }, 429);
  if (code.length !== 6) return json({ ok: false, error: "code" }, 422);
  const r = checkCode(email, code);
  if (r !== "ok") return json({ ok: false, error: r === "old" ? "code_old" : "code" }, 401);
  return welcome(accountForEmail(email));
}
