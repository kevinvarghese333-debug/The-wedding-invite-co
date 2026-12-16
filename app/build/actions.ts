"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { countRecentByIp, createSite, getSite, setAccount } from "@/lib/builder/sites";
import { getBase, rememberOwner } from "@/lib/builder/server";
import { findTemplate } from "@/lib/builder/templates";
import { findDesign } from "@/lib/builder/designs";
import { cleanAddons } from "@/lib/builder/addons";
import { isAdmin } from "@/lib/auth";
import { currentAccount } from "@/lib/accounts";
import { SRC_COOKIE, TEAM_COOKIE } from "@/lib/analytics";

/* "Use this design": a new draft with the template's sample wording, owned by this browser. */
export async function startDesign(fd: FormData) {
  const id = String(fd.get("template") || "");
  const t = findTemplate(id) ?? findDesign(id);
  const base = await getBase();
  if (!t) redirect(`${base}/`);
  const h = await headers();
  const ip = (h.get("x-forwarded-for") || "").split(",")[0].trim() || h.get("x-real-ip") || "local";
  if (countRecentByIp(ip, 60) >= 25) redirect(`${base}/?busy=1`);
  // Who started it: one of us testing (kept out of the scorecard), and where the couple first came from.
  const jar = await cookies();
  const team = jar.get(TEAM_COOKIE)?.value === "1" || (await isAdmin());
  const src = (jar.get(SRC_COOKIE)?.value || "").replace(/[^a-z0-9.-]/gi, "").slice(0, 40);
  const siteId = createSite(t.id, ip, String(fd.get("palette") || ""), cleanAddons(fd.getAll("addons")), { team, src });
  await rememberOwner(getSite(siteId)!);
  const account = await currentAccount();
  if (account) setAccount(siteId, account.id);
  redirect(`${base}/edit/${siteId}`);
}
