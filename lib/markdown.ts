/* A small Markdown renderer for blog posts: headings, paragraphs, lists, quotes, links, pictures, bold and italic.
   Everything is escaped first, links must be https or on this site, and pictures must sit beside the post. */

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export function headingId(text: string) {
  return text
    .toLowerCase()
    .replace(/\*|_|`/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

type Opts = { image: (file: string) => string | null; siteHosts: string[] };

function href(raw: string, opts: Opts): { url: string; external: boolean } | null {
  const url = raw.replace(/&amp;/g, "&");
  if (url.startsWith("#")) return { url, external: false };
  if (/^\/(?!\/)/.test(url)) return { url, external: false };
  const m = url.match(/^https:\/\/([^/?#]+)/i);
  if (!m) return null;
  return { url, external: !opts.siteHosts.some((h) => m[1].toLowerCase() === h || m[1].toLowerCase().endsWith(`.${h}`)) };
}

function inline(text: string, opts: Opts): string {
  let out = esc(text);
  out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_all, alt: string, src: string) => {
    const url = opts.image(src);
    return url ? `<img src="${esc(url)}" alt="${alt}" loading="lazy" decoding="async">` : "";
  });
  out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (all, label: string, raw: string) => {
    const h = href(raw, opts);
    if (!h) return label;
    return h.external ? `<a href="${esc(h.url)}" target="_blank" rel="noopener">${label}</a>` : `<a href="${esc(h.url)}">${label}</a>`;
  });
  out = out.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(^|[^*])\*(?!\s)(.+?)\*/g, "$1<em>$2</em>");
  return out;
}

const BLOCK = /^(#{2,4}\s|>|-\s|\d+\.\s)/;

function blocks(lines: string[], opts: Opts): string {
  const out: string[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const h = line.match(/^(#{2,4})\s+(.*)$/);
    if (h) {
      const level = h[1].length;
      out.push(`<h${level} id="${headingId(h[2])}">${inline(h[2], opts)}</h${level}>`);
      i++;
      continue;
    }
    if (line.startsWith(">")) {
      const inner: string[] = [];
      while (i < lines.length && lines[i].startsWith(">")) inner.push(lines[i++].replace(/^>\s?/, ""));
      out.push(`<blockquote>${blocks(inner, opts)}</blockquote>`);
      continue;
    }
    if (/^-\s/.test(line) || /^\d+\.\s/.test(line)) {
      const ordered = /^\d+\.\s/.test(line);
      const items: string[] = [];
      const re = ordered ? /^\d+\.\s+/ : /^-\s+/;
      while (i < lines.length && re.test(lines[i])) items.push(lines[i++].replace(re, ""));
      const tag = ordered ? "ol" : "ul";
      out.push(`<${tag}>${items.map((t) => `<li>${inline(t, opts)}</li>`).join("")}</${tag}>`);
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !BLOCK.test(lines[i])) para.push(lines[i++].trim());
    const onlyImage = para.length === 1 && /^!\[[^\]]*\]\([^)\s]+\)$/.test(para[0]);
    const html = para.map((p) => inline(p, opts)).join("<br>");
    if (onlyImage) {
      if (html) out.push(`<figure>${html}</figure>`);
    } else {
      out.push(`<p>${html}</p>`);
    }
  }
  return out.join("\n");
}

export function renderMarkdown(md: string, opts: Opts): string {
  return blocks(md.replace(/\r\n/g, "\n").split("\n"), opts);
}

const plain = (s: string) =>
  s
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*?|_/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** Question-and-answer pairs from a "Questions…" or "FAQ" section: a bold question line, then the answer. */
export function faqPairs(md: string): [string, string][] {
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const start = lines.findIndex((l) => /^##\s+.*(question|faq)/i.test(l));
  if (start < 0) return [];
  let end = lines.findIndex((l, n) => n > start && /^##\s/.test(l));
  if (end < 0) end = lines.length;
  const pairs: [string, string][] = [];
  for (const para of lines.slice(start + 1, end).join("\n").split(/\n\s*\n/)) {
    const m = para.trim().match(/^\*\*(.+?)\*\*\n([\s\S]+)$/);
    if (m) pairs.push([plain(m[1]), plain(m[2])]);
  }
  return pairs;
}
