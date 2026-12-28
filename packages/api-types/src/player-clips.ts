/**
 * Clips from the plugin's recorder (backend `web_api/routes/player_clips.py`).
 * Private to the account's owner. A clip is a small recording; `state` says
 * whether the server has turned it into something the viewer can play.
 */
import { z } from "zod";

export const PLAYER_CLIP_ID = /^\d{14}-[0-9a-f]{8}$/;

export const MyClipCountsSchema = z.object({
  players: z.array(z.object({ player_id: z.number().int(), clips: z.number().int() })),
});
export type MyClipCounts = z.infer<typeof MyClipCountsSchema>;

export const PlayerClipSchema = z.object({
  id: z.string().regex(PLAYER_CLIP_ID),
  player_id: z.number().int(),
  created_at: z.string(),
  /** The player asked for it, rather than an achievement. */
  custom: z.boolean(),
  /** What it shows: `type` is a submission type, `name` the plugin's words for it. */
  moments: z.array(z.object({ type: z.string(), name: z.string() })),
  seconds: z.number().int(),
});
export type PlayerClip = z.infer<typeof PlayerClipSchema>;

export const PlayerClipsSchema = z.object({
  player_id: z.number().int(),
  player_name: z.string(),
  custom_max: z.number().int(),
  automatic_max: z.number().int(),
  clips: z.array(PlayerClipSchema),
});
export type PlayerClips = z.infer<typeof PlayerClipsSchema>;

export const PlayerClipDetailSchema = PlayerClipSchema.extend({
  state: z.enum(["stored", "waiting", "ready", "failed"]),
  /** Milliseconds into the clip where it begins. */
  start: z.number().int(),
  error: z.string().nullable(),
});
export type PlayerClipDetail = z.infer<typeof PlayerClipDetailSchema>;
