"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { markTeamDevice, requireAdmin } from "@/lib/auth";
import { saveInputs } from "@/lib/scorecard";
import { setTeam } from "@/lib/builder/sites";

const num = (fd: FormData, k: string) => {
  const raw = String(fd.get(k) || "").replace(/[^\d.]/g, "");
  if (!raw) return null;
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) && n >= 0 ? n : null;
};

/* Ad spend, team hours and referrals we heard about, for one week. */
export async function saveWeekAction(fd: FormData) {
  await requireAdmin();
  const week = String(fd.get("week") || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(week)) redirect("/admin/scorecard");
  const spend = num(fd, "ad_spend");
  const hours = num(fd, "hours");
  const refs = num(fd, "referrals");
  saveInputs({
    week,
    ad_spend: spend == null ? null : Math.round(spend),
    hours: hours == null ? null : Math.round(hours * 10) / 10,
    referrals: refs == null ? null : Math.round(refs),
    note: String(fd.get("note") || "").trim().slice(0, 500) || null,
  });
  revalidatePath("/admin/scorecard");
  redirect(`/admin/scorecard?w=${week}&saved=1`);
}

/* This phone or laptop is ours: stop counting its visits and drafts. */
export async function teamDeviceAction() {
  await requireAdmin();
  await markTeamDevice();
  redirect("/admin/scorecard?device=1");
}

/* A draft we made ourselves (or a real one marked by mistake). */
export async function setTeamAction(fd: FormData) {
  await requireAdmin();
  const id = String(fd.get("id") || "").slice(0, 20);
  setTeam(id, fd.get("on") === "1");
  revalidatePath("/admin/sites");
  revalidatePath(`/admin/sites/${id}`);
  redirect(`/admin/sites/${id}?saved=${encodeURIComponent(fd.get("on") === "1" ? "Marked as our test. It no longer counts on the scorecard." : "Counted as a real couple again.")}`);
}
