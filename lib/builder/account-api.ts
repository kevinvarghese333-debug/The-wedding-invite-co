/* Shared by the log-in routes: the request must come from our own pages, so no other site can log someone in or out. */
import { getLang } from "@/lib/builder/locale";
import { isLang, translator } from "@/lib/i18n/builder";
import { keepDrafts } from "@/lib/builder/server";
import { logIn, type Account } from "@/lib/accounts";
import { json } from "@/lib/builder/api";

export async function ownPage(req: Request): Promise<Record<string, unknown> | null> {
  const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").toLowerCase();
  let from = "";
  try {
    from = new URL(req.headers.get("origin") || "").host.toLowerCase();
  } catch {}
  if (!from || from !== host || !(req.headers.get("content-type") || "").startsWith("application/json")) return null;
  const b = await req.json().catch(() => null);
  return b && typeof b === "object" ? (b as Record<string, unknown>) : {};
}

export const refused = () => json({ ok: false, error: "generic" }, 403);

/** The words of the page they're on: API addresses carry no language, so the page says which. */
export const wordsFor = async (lang: unknown) => translator(isLang(lang) ? lang : await getLang());

export async function welcome(a: Account) {
  await keepDrafts(a);
  await logIn(a);
  return json({ ok: true });
}
