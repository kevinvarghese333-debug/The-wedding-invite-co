import { NextResponse, type NextRequest } from "next/server";

/* build.<domain> serves the invitation builder, which lives at /build in this app.
   On that host, /edit/abc is answered by /build/edit/abc. API routes, Next's files and
   public files pass through untouched. Published invitations live on the main domain.

   The builder also answers in other languages under a prefix: build.<domain>/de/d/kolam (or /build/de/d/kolam on the
   main domain) is the German page. The prefix is removed here and passed on as the x-twic-lang header.
   Keep this list in step with LANGS in lib/i18n/builder.ts. */
const LANGS = ["de", "es", "fr", "pt", "it", "hi", "ml"];
const LANG_COOKIE = "twic_lang";
const BUILD = /^\/build(?=\/|$)/;

function split(path: string) {
  const m = path.match(/^\/([a-z]{2})(?=\/|$)(.*)$/);
  return m && LANGS.includes(m[1]) ? { lang: m[1], rest: m[2] || "/" } : { lang: "", rest: path };
}

/** Pages where a remembered language sends you to the translated address. */
const TRANSLATED = (rest: string) => rest === "/" || rest.startsWith("/d/");

export function middleware(req: NextRequest) {
  const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").split(":")[0].toLowerCase();
  const { pathname, search } = req.nextUrl;
  if (pathname.startsWith("/api/")) return NextResponse.next();
  const onBuild = host.startsWith("build.");
  if (!onBuild && !BUILD.test(pathname)) return NextResponse.next();

  if (onBuild && (pathname.startsWith("/i/") || pathname.startsWith("/admin"))) {
    const proto = req.headers.get("x-forwarded-proto") || req.nextUrl.protocol.replace(":", "");
    const port = req.nextUrl.port && !req.headers.get("x-forwarded-host") ? `:${req.nextUrl.port}` : "";
    return NextResponse.redirect(`${proto}://${host.slice("build.".length)}${port}${pathname}${search}`, 308);
  }

  // The builder path without /build, and what goes in front of it in links on this host.
  const hasBuild = BUILD.test(pathname);
  const inner = hasBuild ? pathname.slice(6) || "/" : pathname;
  const prefix = hasBuild ? "/build" : "";
  const { lang, rest } = split(inner);

  // A language chosen earlier: open the home and design pages in it.
  const remembered = req.cookies.get(LANG_COOKIE)?.value || "";
  if (!lang && req.method === "GET" && LANGS.includes(remembered) && TRANSLATED(rest) && !req.headers.get("rsc")) {
    const url = req.nextUrl.clone();
    url.pathname = `${prefix}/${remembered}${rest === "/" ? "" : rest}`;
    return NextResponse.redirect(url, 307);
  }

  const headers = new Headers(req.headers);
  headers.set("x-twic-lang", lang || "en");
  const url = req.nextUrl.clone();
  url.pathname = `/build${rest === "/" ? "" : rest}`;
  if (url.pathname === pathname) return NextResponse.next({ request: { headers } });
  return NextResponse.rewrite(url, { request: { headers } });
}

export const config = {
  // Skip Next's own files and anything with a file extension (images, music, robots.txt…).
  matcher: ["/((?!_next/|.*\\.[a-zA-Z0-9]{2,5}$).*)"],
};
