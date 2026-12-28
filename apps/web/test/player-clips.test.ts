import assert from "node:assert/strict";
import { test } from "node:test";
import {
  AdminClipsOverviewSchema,
  AdminClipsSchema,
  PLAYER_CLIP_ID,
  PlayerClipDetailSchema,
  PlayerClipsSchema,
} from "@droptracker/api-types";
import { mockAdminClips, mockAdminClipsOverview, mockPlayerClips } from "@/lib/mock-data";
import { clipLength, clipTitle } from "@/lib/player-clips";

test("a clip list and an opened clip match the contract", () => {
  const list = PlayerClipsSchema.parse(mockPlayerClips(0));
  PlayerClipDetailSchema.parse({ ...list.clips[0], state: "ready", start: 37, error: null });
  assert.throws(() => PlayerClipDetailSchema.parse({ ...list.clips[0], state: "gone", start: 0, error: null }));
});

test("the staff page's data matches the contract", () => {
  AdminClipsSchema.parse(mockAdminClips());
  AdminClipsOverviewSchema.parse(mockAdminClipsOverview());
  AdminClipsOverviewSchema.parse({ ...mockAdminClipsOverview(), fly: null });
});

test("only a whole clip id passes, since it becomes part of a backend path", () => {
  assert.equal(PLAYER_CLIP_ID.test("20261228120000-0a1b2c3d"), true);
  for (const bad of ["", "../me", "20261228120000-0a1b2c3d/bundle", "x20261228120000-0a1b2c3d", "20261228120000-0A1B2C3D"])
    assert.equal(PLAYER_CLIP_ID.test(bad), false);
});

test("a clip is named after what it shows, once each", () => {
  const drop = { type: "DROP", name: "Drop: Dragon claws" };
  const clog = { type: "COLLECTION_LOG", name: "Collection log: Dragon claws" };
  assert.equal(clipTitle({ moments: [drop, clog, drop] }), "Drop: Dragon claws + Collection log: Dragon claws");
  assert.equal(clipTitle({ moments: [] }), null);
  assert.equal(clipLength(95), "1:35");
  assert.equal(clipLength(5), "0:05");
});
