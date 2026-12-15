import { readFile } from "node:fs/promises";
import path from "node:path";

/* The blog. Posts live in content/blog/<slug>/post.md (with their pictures beside them) and are listed, newest first,
   in content/blog/posts.json. The site reads them from the GitHub copy of that folder, so a new post goes live
   with one commit to main and no rebuild (within about ten minutes). If GitHub can't be reached it falls back to
   the copy built into the container. A post marked `status: draft` is never shown. */

export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  date: string; // YYYY-MM-DD
  updated: string;
  author: string;
  keywords: string[];
  cover: string;
  coverAlt: string;
  body: string; // Markdown
};

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const FILE = /^[a-z0-9]+(?:-[a-z0-9]+)*\.(?:jpg|jpeg|png|webp)$/;
const TTL = 10 * 60 * 1000;
const LOCAL = path.join(process.cwd(), "content", "blog");

function remote() {
  const src = process.env.BLOG_SOURCE ?? "https://raw.githubusercontent.com/kevinvarghese333-debug/the-wedding-invite-co/main/content/blog";
  return src.replace(/\/$/, "");
}

type Entry = { at: number; value: unknown };
const memo = new Map<string, Entry>();

/** Keeps each answer for ten minutes; if a refresh fails, the last good answer is used. */
async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = memo.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.value as T;
  try {
    const value = await load();
    memo.set(key, { at: Date.now(), value });
    return value;
  } catch (e) {
    if (hit) return hit.value as T;
    throw e;
  }
}

async function blogFile(rel: string): Promise<Buffer | null> {
  const src = remote();
  if (src) {
    try {
      const res = await fetch(`${src}/${rel}`, { cache: "no-store", signal: AbortSignal.timeout(6000) });
      if (res.ok) return Buffer.from(await res.arrayBuffer());
    } catch {
      /* fall through to the built-in copy */
    }
  }
  try {
    return await readFile(path.join(LOCAL, rel));
  } catch {
    return null;
  }
}

async function slugs(): Promise<string[]> {
  return cached("index", async () => {
    const buf = await blogFile("posts.json");
    if (!buf) return [];
    const data = JSON.parse(buf.toString("utf8")) as { posts?: unknown };
    return Array.isArray(data.posts) ? data.posts.filter((s): s is string => typeof s === "string" && SLUG.test(s)) : [];
  });
}

const unquote = (s: string) => s.trim().replace(/^"([\s\S]*)"$/, "$1").replace(/\\"/g, '"');

/** Reads the small part of YAML the posts use: `key: value` lines and `key:` followed by `  - item` lines. */
function parse(raw: string) {
  const m = raw.replace(/\r\n/g, "\n").match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return null;
  const data: Record<string, string | string[]> = {};
  let list = "";
  for (const line of m[1].split("\n")) {
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item && list) {
      (data[list] as string[]).push(unquote(item[1]));
      continue;
    }
    const kv = line.match(/^([a-z_]+):\s*(.*)$/);
    if (!kv) continue;
    if (kv[2].trim() === "") {
      list = kv[1];
      data[list] = [];
    } else {
      list = "";
      data[kv[1]] = unquote(kv[2]);
    }
  }
  return { data, body: m[2].trim() };
}

const str = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

async function loadPost(slug: string): Promise<BlogPost | null> {
  return cached(`post:${slug}`, async () => {
    const buf = await blogFile(`${slug}/post.md`);
    const parsed = buf ? parse(buf.toString("utf8")) : null;
    if (!parsed) return null;
    const d = parsed.data;
    if (str(d.status) === "draft" || !str(d.title)) return null;
    const date = /^\d{4}-\d{2}-\d{2}$/.test(str(d.date)) ? str(d.date) : "";
    const updated = /^\d{4}-\d{2}-\d{2}$/.test(str(d.updated)) ? str(d.updated) : date;
    const cover = FILE.test(str(d.cover)) ? str(d.cover) : "";
    return {
      slug,
      title: str(d.title),
      description: str(d.description),
      date,
      updated,
      author: str(d.author) || "The Wedding Invite Co.",
      keywords: Array.isArray(d.keywords) ? d.keywords : [],
      cover,
      coverAlt: str(d.cover_alt) || str(d.title),
      body: parsed.body,
    };
  });
}

/** Published posts, newest first. */
export async function listPosts(): Promise<BlogPost[]> {
  try {
    const all = await Promise.all((await slugs()).map((s) => loadPost(s).catch(() => null)));
    return all.filter((p): p is BlogPost => p !== null).sort((a, b) => b.date.localeCompare(a.date));
  } catch {
    return [];
  }
}

export async function getPost(slug: string): Promise<BlogPost | null> {
  if (!SLUG.test(slug)) return null;
  try {
    if (!(await slugs()).includes(slug)) return null;
    return await loadPost(slug);
  } catch {
    return null;
  }
}

/** A picture that belongs to a listed post. */
export async function blogImage(slug: string, file: string): Promise<Buffer | null> {
  if (!SLUG.test(slug) || !FILE.test(file)) return null;
  try {
    if (!(await slugs()).includes(slug)) return null;
    return await cached(`img:${slug}/${file}`, () => blogFile(`${slug}/${file}`));
  } catch {
    return null;
  }
}

export const blogImageUrl = (slug: string, file: string) => `/blog/${slug}/${file}`;

export function readingMinutes(md: string) {
  return Math.max(1, Math.round(md.split(/\s+/).filter(Boolean).length / 200));
}

export function formatDate(iso: string) {
  if (!iso) return "";
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
