import { json } from "@/lib/builder/api";
import { ownPage, refused } from "@/lib/builder/account-api";
import { forgetDrafts } from "@/lib/builder/server";
import { currentAccount, logOut } from "@/lib/accounts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!(await ownPage(req))) return refused();
  const a = await currentAccount();
  if (a) await forgetDrafts(a);
  await logOut();
  return json({ ok: true });
}
