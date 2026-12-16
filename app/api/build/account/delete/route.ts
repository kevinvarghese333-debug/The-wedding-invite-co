import { json } from "@/lib/builder/api";
import { ownPage, refused } from "@/lib/builder/account-api";
import { mySites, rememberOwner } from "@/lib/builder/server";
import { currentAccount, deleteAccount, logOut } from "@/lib/accounts";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* Forgets their name, email and picture. This browser keeps its designs, so nobody loses an invitation by doing this. */
export async function POST(req: Request) {
  if (!(await ownPage(req))) return refused();
  const a = await currentAccount();
  if (!a) return json({ ok: false, error: "generic" }, 401);
  for (const s of await mySites()) await rememberOwner(s);
  deleteAccount(a);
  await logOut();
  return json({ ok: true });
}
