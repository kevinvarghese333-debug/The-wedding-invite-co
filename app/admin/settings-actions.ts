"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { upiIdOk } from "@/lib/builder/upi";
import { SETTING_FIELDS, getSettings, setSetting } from "@/lib/settings";
import { deletePhoto, savePhoto } from "@/lib/couples";

export async function saveSettings(fd: FormData) {
  await requireAdmin();
  // Only what the form showed: a field that isn't on the page keeps its value.
  const shown = new Set(fd.getAll("_field").map(String));
  let badUpi = "";
  for (const f of SETTING_FIELDS) {
    if (!shown.has(f.key)) continue;
    if (f.type === "toggle") {
      setSetting(f.key, fd.get(f.key) === "on" ? "on" : "off");
      continue;
    }
    const v = String(fd.get(f.key) ?? "").trim().slice(0, f.type === "textarea" ? 1200 : 300);
    // Money goes to this ID, so a mistyped one isn't saved: the old one stays.
    if (f.key === "upi_id" && v && !upiIdOk(v)) {
      badUpi = v;
      continue;
    }
    // An emptied number stays empty (and hidden); other emptied fields go back to their usual value.
    setSetting(f.key, f.key.startsWith("stats_") ? v : v || null);
  }
  const file = fd.get("founder_photo");
  const old = getSettings().founder_photo;
  if (file instanceof File && file.size > 0) {
    try {
      const name = await savePhoto(file);
      setSetting("founder_photo", name);
      deletePhoto(old ?? null);
    } catch (e) {
      redirect("/admin/settings?error=" + encodeURIComponent((e as Error).message));
    }
  } else if (fd.get("remove_founder_photo") === "yes") {
    deletePhoto(old ?? null);
    setSetting("founder_photo", null);
  }
  revalidatePath("/", "layout");
  if (badUpi) redirect("/admin/settings?error=" + encodeURIComponent(`"${badUpi}" isn't a UPI ID, so it wasn't saved. It should look like yourname@okbank. Everything else is saved.`));
  redirect("/admin/settings?saved=1");
}
