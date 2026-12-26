import assert from "node:assert/strict";
import { test } from "node:test";

import { caGoalAfterChange, namedCaTasks, searchCaTasks } from "../lib/events";

const TASKS = [
  { name: "Axe Enthusiast", tier: "Grandmaster", monster: "Vardorvis", description: "" },
  { name: "Budget Cutter", tier: "Hard", monster: "Vardorvis", description: "" },
  { name: "You're a wizard", tier: "Elite", monster: "Fortis Colosseum", description: "" },
];
const names = (q: string, chosen: string[] = []) =>
  searchCaTasks(TASKS, q, chosen).map((t) => t.name);

test("achievements are found by name, boss or tier", () => {
  assert.deepEqual(names("axe"), ["Axe Enthusiast"]);
  assert.deepEqual(names("vardorvis"), ["Axe Enthusiast", "Budget Cutter"]);
  assert.deepEqual(names("vardorvis hard"), ["Budget Cutter"]);
  assert.deepEqual(names("youre"), ["You're a wizard"]);
  assert.deepEqual(names("vardorvis", ["Axe Enthusiast"]), ["Budget Cutter"]);
  assert.deepEqual(names("  "), []);
});

test("a saved task reopens with the achievements it names", () => {
  assert.deepEqual(namedCaTasks("Axe Enthusiast", {}), ["Axe Enthusiast"]);
  assert.deepEqual(namedCaTasks(null, { task_names: ["A", "B"] }), ["A", "B"]);
  assert.deepEqual(namedCaTasks(null, { task_names: ["A"], monsters: ["Zulrah"] }), []);
});

test("the goal follows the list until someone lowers it", () => {
  assert.equal(caGoalAfterChange(1, 0, 1), 1);
  assert.equal(caGoalAfterChange(1, 1, 2), 2);
  assert.equal(caGoalAfterChange(2, 3, 4), 2);
  assert.equal(caGoalAfterChange(3, 3, 2), 2);
  assert.equal(caGoalAfterChange(1, 1, 0), 1);
});
