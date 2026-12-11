"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { deletePhoto, savePhoto } from "@/lib/couples";
import { createWork, deleteWork, getWork, moveWork, updateWork, type Work } from "@/lib/works";
import { findDesign } from "@/lib/builder/designs";
import { findTemplate } from "@/lib/builder/templates";

const str = (fd: FormData, k: string, max: number) => String(fd.get(k) || "").trim().slice(0, max);
const back = (q = ""): never => {
  revalidatePath("/work");
  revalidatePath("/admin/work");
  redirect(`/admin/work${q}`);
};
const fail = (m: string) => back("?error=" + encodeURIComponent(m));

/** A web address, with https:// added when it was left out. Empty when there is none. */
function link(v: string) {
  if (!v) return null;
  const full = /^https?:\/\//i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(full);
    return u.hostname.includes(".") && /^https?:$/.test(u.protocol) ? u.toString() : fail("That link doesn't look right. Copy it from the browser and try again.");
  } catch {
    return fail("That link doesn't look right. Copy it from the browser and try again.");
  }
}

function read(fd: FormData) {
  const design = str(fd, "design", 60);
  const w = {
    names: str(fd, "names", 80),
    note: str(fd, "note", 160) || null,
    link: link(str(fd, "link", 400)),
    design: findDesign(design) || findTemplate(design) ? design : null,
    wide: (fd.get("wide") === "yes" ? 1 : 0) as Work["wide"],
  };
  if (w.names.length < 2) fail("Please add the couple's names.");
  if (!w.link && !w.design) fail("Add the invitation's link, or choose a builder design to show its sample.");
  return w;
}

async function picture(fd: FormData) {
  const f = fd.get("photo");
  if (!(f instanceof File) || !f.size) return null;
  let name = "";
  try {
    name = await savePhoto(f, 2100);
  } catch (e) {
    fail((e as Error).message);
  }
  return name;
}

export async function addWork(fd: FormData) {
  await requireAdmin();
  const w = read(fd);
  const id = createWork({ ...w, photo: await picture(fd), status: "published" }, fd.get("where") !== "last");
  back(`?added=1#w${id}`);
}

export async function editWork(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const old = getWork(id);
  if (!old) return back();
  const w = read(fd);
  const photo = await picture(fd);
  if (photo || fd.get("remove_photo") === "yes") deletePhoto(old.photo);
  updateWork(id, { ...w, ...(photo ? { photo } : fd.get("remove_photo") === "yes" ? { photo: null } : {}) });
  back(`?saved=1#w${id}`);
}

export async function setWorkStatus(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  updateWork(id, { status: fd.get("status") === "hidden" ? "hidden" : "published" });
  back(`#w${id}`);
}

export async function orderWork(fd: FormData) {
  await requireAdmin();
  const id = Number(fd.get("id"));
  const to = String(fd.get("to"));
  if (to === "up" || to === "down" || to === "top") moveWork(id, to);
  back(`#w${id}`);
}

export async function removeWork(fd: FormData) {
  await requireAdmin();
  deleteWork(Number(fd.get("id")));
  back("?deleted=1");
}
