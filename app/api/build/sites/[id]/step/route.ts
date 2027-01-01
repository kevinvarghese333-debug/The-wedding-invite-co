import { editable, json } from "@/lib/builder/api";
import { markStep, setGuide } from "@/lib/builder/sites";
import { isMark, isStep } from "@/lib/builder/guide";
import { ownsSite } from "@/lib/builder/server";
import { isAdmin } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/* The guided builder: remembers the question they're on, and counts the ones they've passed for the scorecard.
   Nothing they typed is sent here. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { site, error } = await editable(id);
  if (error) return error;
  const body = (await req.json().catch(() => ({}))) as { at?: unknown; mark?: unknown; answered?: unknown };
  if (isStep(body.at)) setGuide(site.id, body.at);
  // Us opening a couple's draft from Admin isn't the couple moving on.
  if (isMark(body.mark) && site.guide && (await ownsSite(site)) && !(await isAdmin())) markStep(site.id, body.mark, body.answered !== false);
  return json({ ok: true });
}
