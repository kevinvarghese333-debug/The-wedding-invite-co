"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { addNote, deleteNote, noteFirst, saveNoteFile, showNote } from "@/lib/notes";

const str = (fd: FormData, k: string, max: number) => String(fd.get(k) || "").trim().slice(0, max);
const back = (q = "") => {
  revalidatePath("/");
  revalidatePath("/admin/notes");
  redirect(`/admin/notes${q}`);
};

export async function addNoteAction(fd: FormData) {
  await requireAdmin();
  const names = str(fd, "names", 80);
  const words = str(fd, "words", 600);
  const lang = str(fd, "lang", 30);
  const file = fd.get("file");
  const fail = (m: string) => back("?error=" + encodeURIComponent(m));
  if (!(file instanceof File) || !file.size) return fail("Please choose a screenshot or a voice message.");
  if (words.length < 2) return fail("Please write what the message says.");
  // They go on a public page, so both are asked every time.
  if (fd.get("ok") !== "yes" || fd.get("private") !== "yes") return fail("Please tick both boxes: the couple said yes, and nothing private shows.");
  let saved;
  try {
    saved = await saveNoteFile(file);
  } catch (e) {
    return fail((e as Error).message);
  }
  addNote({ ...saved, names, words, lang });
  back("?added=1");
}

export async function showNoteAction(fd: FormData) {
  await requireAdmin();
  showNote(Number(fd.get("id")), fd.get("show") === "yes");
  back();
}

export async function noteFirstAction(fd: FormData) {
  await requireAdmin();
  noteFirst(Number(fd.get("id")));
  back();
}

export async function deleteNoteAction(fd: FormData) {
  await requireAdmin();
  deleteNote(Number(fd.get("id")));
  back();
}
