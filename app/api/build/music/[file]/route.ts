import { MUSIC_RE, musicDir } from "@/lib/builder/server";
import { serveAudio } from "@/lib/serve-audio";

export const runtime = "nodejs";

/* Songs couples uploaded and tracks added in Admin → Music. */
export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  return MUSIC_RE.test(file) ? serveAudio(musicDir(), file, req) : new Response("Not found", { status: 404 });
}
