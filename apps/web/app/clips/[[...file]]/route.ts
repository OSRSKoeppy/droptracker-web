/**
 * Watching your own recorder clip: /clips/{clip id}.
 *
 *   /clips/{id}          the viewer page (scripts/replay-lab/page/index.html)
 *   /clips/{id}/open     POST: prepare the clip; repeated until it is ready
 *   /clips/{id}/bundle   the playable clip, from the Web API
 *   /clips/app/{file}    the viewer's own code
 *
 * The Web API checks the owner on every clip request; nothing about a clip is
 * decided here. The page and its code hold no one's data but still ask for a
 * login, because only signed-in players have clips.
 */
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { NextResponse, type NextRequest } from "next/server";
import { PLAYER_CLIP_ID } from "@droptracker/api-types";
import { api, ApiError } from "@/lib/api";
import { getUser } from "@/lib/auth";
import { env, SESSION_COOKIE } from "@/lib/env";
import { REPLAY_LAB_DIR, replayLabFile } from "@/lib/replay-lab";

export const dynamic = "force-dynamic";

const PRIVATE = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow" };
const APP = ["viewer", "runtime", "mp4", "wasm"];
type Context = { params: Promise<{ file?: string[] }> };

const plain = (text: string, status: number) => new Response(text, { status, headers: PRIVATE });

async function local(segments: string[]) {
  const file = replayLabFile(segments)!;
  try {
    const full = path.join(REPLAY_LAB_DIR, file.name);
    const { size } = await stat(full);
    return new Response(Readable.toWeb(createReadStream(full)) as ReadableStream, {
      headers: {
        ...PRIVATE,
        "Content-Type": file.type,
        "Content-Length": String(size),
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    console.error(`[clips] missing file ${file.name}`);
    return plain("Not found", 404);
  }
}

export async function GET(req: NextRequest, { params }: Context) {
  const [first = "", second, ...more] = (await params).file ?? [];
  if (more.length) return plain("Not found", 404);

  if (first === "app" && second && APP.includes(second))
    return (await getUser()) ? local([second]) : plain("Sign in", 401);

  if (!PLAYER_CLIP_ID.test(first)) return plain("Not found", 404);
  if (!second) {
    if (await getUser()) return local([]);
    const login = new URL(
      `/api/auth/login?redirect=${encodeURIComponent(`/clips/${first}`)}`,
      env.siteUrl,
    );
    return NextResponse.redirect(login, { status: 302, headers: PRIVATE });
  }
  if (second !== "bundle") return plain("Not found", 404);

  const token = req.cookies.get(SESSION_COOKIE)?.value;
  let upstream: Response;
  try {
    upstream = await fetch(`${env.webApiInternalUrl}/api/v1/me/clips/${first}/bundle`, {
      headers: token ? { cookie: `${SESSION_COOKIE}=${token}` } : {},
      cache: "no-store",
      signal: req.signal,
    });
  } catch {
    return plain("Unavailable", 502);
  }
  if (!upstream.ok || !upstream.body) return plain("Not available", upstream.status);
  const headers = new Headers({
    ...PRIVATE,
    "Content-Type": "application/gzip",
    "X-Content-Type-Options": "nosniff",
  });
  const length = upstream.headers.get("content-length");
  if (length) headers.set("Content-Length", length);
  return new Response(upstream.body, { headers });
}

export async function POST(_req: NextRequest, { params }: Context) {
  const [id = "", action, ...more] = (await params).file ?? [];
  if (more.length || action !== "open" || !PLAYER_CLIP_ID.test(id)) return plain("Not found", 404);
  try {
    return NextResponse.json(await api.openMyClip(id), { headers: PRIVATE });
  } catch (err) {
    if (!(err instanceof ApiError)) throw err;
    return NextResponse.json({ error: err.message }, { status: err.status, headers: PRIVATE });
  }
}
