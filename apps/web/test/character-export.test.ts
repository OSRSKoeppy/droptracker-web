/** lib/character-export.ts: the saved PNG holds the whole character and little else. */
import assert from "node:assert/strict";
import { test } from "node:test";

import { characterFileName, exportCrop, opaqueBounds } from "../lib/character-export";

function image(width: number, height: number, opaque: [number, number][]) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (const [x, y] of opaque) data[(y * width + x) * 4 + 3] = 1;
  return data;
}

test("bounds hold every pixel that is not fully transparent", () => {
  const rgba = image(10, 8, [[3, 2], [7, 4], [5, 6]]);
  assert.deepEqual(opaqueBounds(rgba, 10, 8), { x: 3, y: 2, w: 5, h: 5 });
});

test("bounds reach the edges of the frame", () => {
  assert.deepEqual(opaqueBounds(image(4, 3, [[0, 0], [3, 2]]), 4, 3), { x: 0, y: 0, w: 4, h: 3 });
});

test("an empty frame has no bounds", () => {
  assert.equal(opaqueBounds(image(4, 4, []), 4, 4), null);
});

test("the longest side is the size asked for, whichever way the character is shaped", () => {
  const tall = exportCrop({ x: 100, y: 50, w: 100, h: 300 }, 2048).crop;
  assert.equal(tall.h, 2048);
  assert.ok(tall.w < tall.h);
  const wide = exportCrop({ x: 10, y: 50, w: 400, h: 300 }, 2048).crop;
  assert.equal(wide.w, 2048);
  assert.ok(wide.h < wide.w);
});

test("the crop holds the figure with an even margin", () => {
  const figure = { x: 100, y: 50, w: 100, h: 300 };
  const { scale, crop } = exportCrop(figure, 2048);
  const left = figure.x * scale - crop.x;
  const right = crop.x + crop.w - (figure.x + figure.w) * scale;
  const top = figure.y * scale - crop.y;
  const bottom = crop.y + crop.h - (figure.y + figure.h) * scale;
  assert.ok(left > 0);
  for (const margin of [right, top, bottom]) assert.ok(Math.abs(margin - left) <= 1);
});

test("file names are safe and fall back when there is no name", () => {
  assert.equal(characterFileName("its ozzy"), "its_ozzy-character.png");
  assert.equal(characterFileName("a/b\\c"), "a_b_c-character.png");
  assert.equal(characterFileName(""), "character.png");
  assert.equal(characterFileName(null), "character.png");
});
