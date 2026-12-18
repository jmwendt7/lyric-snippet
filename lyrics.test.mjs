import { test } from "node:test";
import assert from "node:assert/strict";
import { bestLine, estimateClip, parseLrc } from "./lyrics.js";

const lines = parseLrc("[00:10.00] red blue green gold\n[00:18.00] silver purple\n[00:22.00] orange white");

test("estimates exact words within a line with padding", () => {
  assert.deepEqual(estimateClip(lines, 0, "BLUE green", 30), {
    start: 11.5, end: 16.5, matched: true,
  });
});

test("finds phrases spanning consecutive lines", () => {
  assert.deepEqual(estimateClip(lines, 0, "gold silver", 30), {
    start: 15.5, end: 20.5, matched: true,
  });
});

test("selects the beginning of an exact phrase across lines", () => {
  assert.equal(bestLine(lines, "gold silver purple").time, 10);
  assert.deepEqual(estimateClip(lines, 0, "gold silver purple", 30), {
    start: 15.5, end: 22.5, matched: true,
  });
});

test("uses the chosen line when the phrase does not match it", () => {
  assert.deepEqual(estimateClip(lines, 1, "blue green", 30), {
    start: 17.5, end: 22.5, matched: false,
  });
});

test("bounds the last line by the track duration or a 15 second fallback", () => {
  assert.deepEqual(estimateClip(lines, 2, "orange", 26), {
    start: 21.5, end: 24.5, matched: true,
  });
  assert.deepEqual(estimateClip(lines, 2, "", undefined), {
    start: 21.5, end: 37.5, matched: false,
  });
});

test("clamps the start at zero and handles no selected line", () => {
  assert.deepEqual(estimateClip([{ time: 0, text: "hello" }], 0, "hello", 2), {
    start: 0, end: 2.5, matched: true,
  });
  assert.equal(estimateClip(lines, -1, "hello", 30), null);
});
