import { VOICE_RE, voiceDir } from "@/lib/notes";
import { serveAudio } from "@/lib/serve-audio";

export const runtime = "nodejs";

/* Voice messages from couples, shown under "What drives us". */
export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  return VOICE_RE.test(file) ? serveAudio(voiceDir(), file, req) : new Response("Not found", { status: 404 });
}
