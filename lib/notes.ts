/* "What drives us": screenshots and voice messages couples sent us, added in Admin → Couples → Screenshots and voice
   messages. Pictures are saved like the couples' photos (DATA_DIR/photos), recordings in DATA_DIR/voices. Server only. */
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { getDb } from "@/lib/db";
import { deletePhoto, savePhoto } from "@/lib/couples";

export type Note = {
  id: number;
  created_at: string;
  kind: "image" | "voice";
  file: string;
  /** May be empty, when we only know it came from a customer. */
  names: string;
  /** What the message says: read out for a picture, shown under a voice message, and shown for both when translated. */
  words: string;
  /** The language of the message when it isn't English, such as "Malayalam". */
  lang: string;
  shown: number;
  sort: number;
};

export const VOICE_RE = /^[a-f0-9]{24}\.(mp3|m4a|ogg)$/;
const MAX_VOICE = 12 * 1024 * 1024;

let ready = false;
function db() {
  const d = getDb();
  if (!ready) {
    d.exec(`CREATE TABLE IF NOT EXISTS kind_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
      kind TEXT NOT NULL,
      file TEXT NOT NULL,
      names TEXT NOT NULL,
      words TEXT NOT NULL DEFAULT '',
      lang TEXT NOT NULL DEFAULT '',
      shown INTEGER NOT NULL DEFAULT 1,
      sort INTEGER NOT NULL DEFAULT 0
    )`);
    ready = true;
  }
  return d;
}

export function voiceDir() {
  const dir = path.join(process.env.DATA_DIR || path.join(process.cwd(), "data"), "voices");
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** Saves a screenshot or a recording and says which it was. WhatsApp voice messages arrive as .opus or .ogg. */
export async function saveNoteFile(file: File): Promise<Pick<Note, "kind" | "file">> {
  if (file.type.startsWith("image/")) return { kind: "image", file: await savePhoto(file, 1600) };
  const ext = /\.(opus|ogg|oga)$/i.test(file.name) ? "ogg" : /\.(m4a|aac|mp4)$/i.test(file.name) ? "m4a" : /\.mp3$/i.test(file.name) ? "mp3" : "";
  if (!ext) throw new Error("Please choose a picture, or a voice message as MP3, M4A, OGG or OPUS.");
  if (file.size > MAX_VOICE) throw new Error("That recording is over 12 MB. Please choose a shorter one.");
  const name = `${crypto.randomBytes(12).toString("hex")}.${ext}`;
  fs.writeFileSync(path.join(voiceDir(), name), Buffer.from(await file.arrayBuffer()));
  return { kind: "voice", file: name };
}

export const listNotes = (shownOnly = false) =>
  db().prepare(`SELECT * FROM kind_notes ${shownOnly ? "WHERE shown = 1" : ""} ORDER BY sort DESC, id DESC`).all() as Note[];

export const addNote = (n: Pick<Note, "kind" | "file" | "names" | "words" | "lang">) =>
  void db().prepare("INSERT INTO kind_notes (kind, file, names, words, lang) VALUES (?, ?, ?, ?, ?)").run(n.kind, n.file, n.names, n.words, n.lang);

export const showNote = (id: number, shown: boolean) => void db().prepare("UPDATE kind_notes SET shown = ? WHERE id = ?").run(shown ? 1 : 0, id);

export const noteFirst = (id: number) => void db().prepare("UPDATE kind_notes SET sort = (SELECT COALESCE(MAX(sort), 0) + 1 FROM kind_notes) WHERE id = ?").run(id);

export function deleteNote(id: number) {
  const n = db().prepare("SELECT * FROM kind_notes WHERE id = ?").get(id) as Note | undefined;
  if (!n) return;
  db().prepare("DELETE FROM kind_notes WHERE id = ?").run(id);
  if (n.kind === "image") deletePhoto(n.file);
  else if (VOICE_RE.test(n.file)) fs.rmSync(path.join(voiceDir(), n.file), { force: true });
}
