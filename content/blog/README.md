# Blog posts

Each post is a folder named after its address (`/blog/<folder>`), holding `post.md` and its pictures
(lowercase names, `.jpg`, `.png` or `.webp`). `posts.json` lists the folders that are live, newest first.

This folder is built into the site, so a post goes live when the site is rebuilt after it is committed to
`main`. Nothing reads it from GitHub at run time, so the repo can be private. A post with `status: draft` in its front matter is never shown.

Front matter: `title`, `slug`, `description`, `date` (YYYY-MM-DD), optional `updated`, `author`, `keywords`
(a list), `cover`, `cover_alt`, `status`. Body: Markdown headings (`##`), paragraphs, `-` and `1.` lists, `>`
quotes, `**bold**`, `*italic*`, links (https or `/path`) and pictures `![alt](file.jpg)`. A `## Questions...`
section of **bold question** lines followed by answers becomes FAQ search data.
