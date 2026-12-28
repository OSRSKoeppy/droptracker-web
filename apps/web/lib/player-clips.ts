import type { PlayerClip } from "@droptracker/api-types";

/** What a clip shows, in the plugin's words ("Drop: Eternal crystal"). Null
 *  for a recording in which nothing was submitted. */
export function clipTitle(clip: Pick<PlayerClip, "moments">): string | null {
  return [...new Set(clip.moments.map((m) => m.name))].join(" + ") || null;
}

/** 95 -> "1:35". */
export function clipLength(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
