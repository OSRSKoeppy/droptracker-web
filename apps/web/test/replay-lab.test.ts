import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdir, mkdtemp, readdir, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import { gzipSync } from "node:zlib";
import {
  MAX_CLIP_BYTES,
  replayLabClipId,
  replayLabClips,
  replayLabFile,
  replayLabKeyOk,
  replayLabMayOpen,
  replayLabOwns,
  replayLabStore,
} from "@/lib/replay-lab";

test("replay lab serves only its listed files", () => {
  assert.equal(replayLabFile(undefined)?.name, "index.html");
  assert.equal(replayLabFile(["doom"])?.name, "doom.bundle.gz");
  for (const bad of [["..", "x"], ["index.html"], ["constructor"], ["doom", "x"], ["clip", "../upload-key.sha256"], ["clip", "x"], ["clip"], ["inbox"]])
    assert.equal(replayLabFile(bad), null);
});

const lab = () => mkdtemp(path.join(tmpdir(), "replay-lab-"));

test("uploads need the build's key", async () => {
  const dir = await lab();
  const key = "k".repeat(40);
  assert.equal(await replayLabKeyOk(`Bearer ${key}`, dir), false, "no key configured means closed");
  await writeFile(path.join(dir, "upload-key.sha256"), createHash("sha256").update(key).digest("hex") + "\n");
  assert.equal(await replayLabKeyOk(`Bearer ${key}`, dir), true);
  for (const bad of [null, "", key, "Bearer ", `Bearer ${"x".repeat(40)}`]) assert.equal(await replayLabKeyOk(bad, dir), false);
});

test("a stored clip is listed as waiting, then as whatever the converter wrote", async () => {
  const dir = await lab();
  const gz = new Uint8Array([0x1f, 0x8b, 8]);
  const id = (await replayLabStore(gz, dir)) as string;
  assert.deepEqual(await readdir(path.join(dir, "inbox")), [`${id}.json.gz`]);
  assert.deepEqual(await replayLabClips(dir), [{ id, waiting: true }]);
  assert.equal(replayLabFile(["clip", id])?.name, `clips/${id}.bundle.gz`);
  await mkdir(path.join(dir, "clips"));
  await writeFile(path.join(dir, "clips", `${id}.json`), '{"name":"A","from":5}');
  assert.deepEqual(await replayLabClips(dir), [{ name: "A", from: 5, id }]);
});

test("uploads are bounded", async () => {
  const dir = await lab();
  assert.equal(await replayLabStore(new Uint8Array([1, 2]), dir), 415);
  assert.equal(await replayLabStore(new Uint8Array(MAX_CLIP_BYTES + 1), dir), 413);
  for (let i = 0; i < 10; i++) assert.equal(typeof (await replayLabStore(new Uint8Array([0x1f, 0x8b]), dir)), "string");
  assert.equal(await replayLabStore(new Uint8Array([0x1f, 0x8b]), dir), 429);
});

const tester = (...names: string[]) => ({ all: false as const, names });

test("a tester owns only clips under their own account names", () => {
  assert.equal(replayLabOwns({ all: true }, undefined), true);
  assert.equal(replayLabOwns(tester("My Name Joel"), "my_name joel"), true);
  assert.equal(replayLabOwns(tester("a-b c"), "A B_C"), true);
  for (const other of ["someone else", "", " ", undefined, null, 5, ["my name joel"]])
    assert.equal(replayLabOwns(tester("my name joel"), other), false);
  assert.equal(replayLabOwns(tester(), "anyone"), false);
  assert.equal(replayLabOwns(tester(""), ""), false, "an empty name matches nobody");
});

test("a tester's list and files leave out other players' clips", async () => {
  const dir = await lab();
  await mkdir(path.join(dir, "clips"));
  await mkdir(path.join(dir, "inbox"));
  const mine = "20261227100000-aaaaaaaa", theirs = "20261227100001-bbbbbbbb", broken = "20261227100002-cccccccc";
  await writeFile(path.join(dir, "clips", `${mine}.json`), '{"name":"Zezima","from":5}');
  await writeFile(path.join(dir, "clips", `${theirs}.json`), '{"name":"Other","from":5}');
  await writeFile(path.join(dir, "clips", `${broken}.json`), "{");
  const waiting = (name: string) => gzipSync(JSON.stringify({ v: 1, name, moments: [], rows: "x".repeat(5000) }));
  await writeFile(path.join(dir, "inbox", "20261227100003-dddddddd.json.gz"), waiting("zezima"));
  await writeFile(path.join(dir, "inbox", "20261227100004-eeeeeeee.json.gz"), waiting("Other"));
  await writeFile(path.join(dir, "inbox", "20261227100005-ffffffff.json.gz"), new Uint8Array([0x1f, 0x8b, 8]));

  const me = tester("zezima");
  assert.deepEqual(await replayLabClips(dir, me), [
    { id: "20261227100003-dddddddd", waiting: true },
    { name: "Zezima", from: 5, id: mine },
  ]);
  assert.equal((await replayLabClips(dir)).length, 6, "a site admin sees everything");
  assert.equal(await replayLabMayOpen(me, mine, dir), true);
  for (const id of [theirs, broken, "20261227100009-99999999", "../upload-key.sha256"])
    assert.equal(await replayLabMayOpen(me, id, dir), false);
  assert.equal(await replayLabMayOpen({ all: true }, theirs, dir), true);
  assert.equal(replayLabClipId(["clip", mine]), mine);
  for (const bad of [["clip"], ["clip", "x"], ["clips"], undefined]) assert.equal(replayLabClipId(bad), null);
  assert.equal(replayLabFile(["mp4"])?.name, "mp4.js");
});
