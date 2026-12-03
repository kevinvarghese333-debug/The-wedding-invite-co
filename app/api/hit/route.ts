import { NextResponse } from "next/server";
import { cookies, headers } from "next/headers";
import { rateLimited } from "@/lib/auth";
import { cookieDomain, isBot, recordVisit, sourceOf, SRC_COOKIE, TEAM_COOKIE } from "@/lib/analytics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NINETY_DAYS = 90 * 86_400;

/* One page view from the visitor beacon (components/beacon.tsx). Always answers 204. */
export async function POST(req: Request) {
  const done = new NextResponse(null, { status: 204 });
  const h = await headers();
  const jar = await cookies();
  const ua = h.get("user-agent") || "";
  if (isBot(ua) || jar.get(TEAM_COOKIE)?.value === "1") return done;
  const ip = (h.get("x-forwarded-for") || "").split(",")[0].trim() || h.get("x-real-ip") || "local";
  if (rateLimited(`hit:${ip}`, 90, 60_000)) return done;
  let body: { p?: unknown; r?: unknown; q?: unknown };
  try {
    body = JSON.parse((await req.text()).slice(0, 4000));
  } catch {
    return done;
  }
  const path = String(body.p || "/").slice(0, 200);
  if (/^\/(admin|api|i\/)/.test(path) || /^(\/build)?(\/[a-z]{2})?\/(edit|preview|publish|links|rsvps|mine|open)\//.test(path)) return done;
  const host = (h.get("x-forwarded-host") || h.get("host") || "").toLowerCase();
  const area = host.startsWith("build.") || path.startsWith("/build") ? "builder" : "site";
  const src = sourceOf(String(body.r || ""), new URLSearchParams(String(body.q || "")));
  recordVisit({ ip, ua, area, path, src });
  // First outside source this browser came from, so a later draft or enquiry can be traced to it.
  // "direct" says nothing, so a real source seen later (an invitation, Instagram) takes its place.
  const had = jar.get(SRC_COOKIE)?.value;
  if (src !== "internal" && (!had || (had === "direct" && src !== "direct"))) {
    done.cookies.set(SRC_COOKIE, src, { path: "/", maxAge: NINETY_DAYS, sameSite: "lax", domain: cookieDomain(), secure: h.get("x-forwarded-proto") === "https" });
  }
  return done;
}
