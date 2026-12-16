import { cookies } from "next/headers";
import { json } from "@/lib/builder/api";
import { clientIp, savedCode } from "@/lib/builder/server";
import { getCurrency } from "@/lib/builder/locale";
import { OFFER_COOKIE } from "@/lib/builder/offer";
import { GIFT_COOKIE, GIFT_EXPIRES, giftSeason, openGift, openedHere } from "@/lib/builder/gifts";
import { rateLimited } from "@/lib/auth";
import { TEAM_COOKIE } from "@/lib/analytics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* POST {day}: opens today's gift box. The date is checked here, in Indian time, so no other box can be opened.
   Opening it again in the same browser gives the same code. The code is saved for checkout unless a better one is. */
export async function POST(req: Request) {
  const season = giftSeason();
  const b = (await req.json().catch(() => ({}))) as { day?: unknown };
  if (!season || b.day !== season.today) return json({ ok: false, error: "day" }, 409);
  const jar = await cookies();
  const opened = openedHere(jar.get(GIFT_COOKIE)?.value);
  let gift = opened.find((g) => g.day === season.today);
  if (!gift) {
    const ip = clientIp(req);
    // Whole neighbourhoods share one address on Indian mobile networks, so this only stops scripts.
    if (rateLimited(`gift:${ip}`, 30, 60 * 60 * 1000)) return json({ ok: false, error: "busy" }, 429);
    gift = openGift(season.today, ip, jar.get(TEAM_COOKIE)?.value === "1");
  }
  const keep = { path: "/", sameSite: "lax" as const, secure: process.env.NODE_ENV === "production" };
  jar.set(GIFT_COOKIE, [...opened.filter((g) => g.code !== gift.code), gift].map((g) => g.code).join("."), { ...keep, httpOnly: true, expires: new Date(GIFT_EXPIRES + 7 * 86_400_000) });

  const saved = await savedCode(await getCurrency());
  const better = saved && saved.code !== gift.code && (saved.value != null || saved.percent >= gift.percent) ? saved : null;
  if (!better) jar.set(OFFER_COOKIE, gift.code, { ...keep, maxAge: 365 * 24 * 60 * 60 });
  return json({ ok: true, code: gift.code, percent: gift.percent, kept: better ? { code: better.code, percent: better.percent, from: better.from } : null });
}
