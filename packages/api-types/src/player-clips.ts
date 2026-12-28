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

/** The MP4 our server makes for a browser that cannot. */
export const PlayerClipVideoSchema = z.object({
  state: z.enum(["none", "waiting", "ready", "failed"]),
  error: z.string().nullable(),
});
export type PlayerClipVideo = z.infer<typeof PlayerClipVideoSchema>;

/* ---- /admin/clips (site staff) ---- */

export const CLIP_VIDEO_STATUSES = ["preparing", "queued", "rendering", "done", "failed"] as const;
const ClipVideoStatusSchema = z.enum(CLIP_VIDEO_STATUSES);
/** A clan's notification, the clip's owner, or a Bug Tester's upload. */
const ClipVideoReasonSchema = z.enum(["post", "request", "tester"]);

export const AdminClipSchema = PlayerClipSchema.extend({
  player_name: z.string().nullable(),
  bytes: z.number().int(),
  state: PlayerClipDetailSchema.shape.state,
  videos: z.array(
    z.object({
      reason: ClipVideoReasonSchema,
      status: ClipVideoStatusSchema,
      error: z.string().nullable(),
    }),
  ),
});
export type AdminClip = z.infer<typeof AdminClipSchema>;

export const AdminClipsSchema = z.object({
  page: z.number().int(),
  limit: z.number().int(),
  total: z.number().int(),
  clips: z.array(AdminClipSchema),
});
export type AdminClips = z.infer<typeof AdminClipsSchema>;

const ClipVideoRowSchema = z.object({
  id: z.number().int(),
  clip_id: z.string(),
  player_id: z.number().int(),
  player_name: z.string().nullish(),
  /** Holds nearby players' names and chat; only ever posted to the clan's Discord. */
  names: z.boolean(),
  reason: ClipVideoReasonSchema,
  status: ClipVideoStatusSchema,
  tries: z.number().int(),
  created_at: z.string().nullable(),
  finished_at: z.string().nullable(),
  seconds: z.number().int().nullable(),
  bytes: z.number().int().nullable(),
  error: z.string().nullable(),
});

export const ClipMachinesSchema = z.object({
  app: z.string(),
  checked_at: z.string().nullable(),
  machines: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      state: z.string(),
      region: z.string(),
      cpus: z.number().nullable(),
      memory_mb: z.number().nullable(),
    }),
  ),
  /** What a running machine is assumed to cost. */
  hourly_usd: z.number(),
  /** Keeping the stopped machines' disks. */
  idle_usd_month: z.number(),
  /** This month, then last month. */
  months: z.array(
    z.object({
      month: z.string(),
      runs: z.number().int(),
      seconds: z.number().int(),
      usd: z.number(),
    }),
  ),
});
export type ClipMachines = z.infer<typeof ClipMachinesSchema>;

export const AdminClipsOverviewSchema = z.object({
  clips: z.object({
    total: z.number().int(),
    players: z.number().int(),
    bytes: z.number().int(),
    custom: z.number().int(),
  }),
  disk: z.object({
    recordings: z.number().int(),
    playable: z.number().int(),
    videos: z.number().int(),
    free: z.number().int().nullable(),
    converting: z.number().int(),
  }),
  days: z.array(
    z.object({
      date: z.string(),
      clips: z.number().int(),
      bytes: z.number().int(),
      videos: z.number().int(),
    }),
  ),
  top_players: z.array(
    z.object({
      player_id: z.number().int(),
      player_name: z.string().nullable(),
      clips: z.number().int(),
      bytes: z.number().int(),
    }),
  ),
  videos: z.object({
    enabled: z.boolean(),
    statuses: z.record(ClipVideoStatusSchema, z.number().int()),
    reasons: z.record(ClipVideoReasonSchema, z.number().int()),
    average_seconds: z.number().nullable(),
    average_bytes: z.number().nullable(),
    recent: z.array(ClipVideoRowSchema),
  }),
  posts: z.object({
    waiting: z.number().int(),
    matched: z.number().int(),
    sent: z.number().int(),
    expired: z.number().int(),
    failed: z.number().int(),
  }),
  /** Null until the rented machines are set up. */
  fly: ClipMachinesSchema.nullable(),
});
export type AdminClipsOverview = z.infer<typeof AdminClipsOverviewSchema>;
