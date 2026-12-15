# Blog posts

Each post is a folder named after its address (`/blog/<folder>`), holding `post.md` and its pictures
(lowercase names, `.jpg`, `.png` or `.webp`). `posts.json` lists the folders that are live, newest first.

The site reads this folder from GitHub `main`, so a post goes live about ten minutes after it is committed
there, with no rebuild. A post with `status: draft` in its front matter is never shown.

Front matter: `title`, `slug`, `description`, `date` (YYYY-MM-DD), optional `updated`, `author`, `keywords`
(a list), `cover`, `cover_alt`, `status`. Body: Markdown headings (`##`), paragraphs, `-` and `1.` lists, `>`
quotes, `**bold**`, `*italic*`, links (https or `/path`) and pictures `![alt](file.jpg)`. A `## Questions...`
section of **bold question** lines followed by answers becomes FAQ search data.
