import assert from "node:assert/strict";
import test from "node:test";
import { calculateAge } from "./calculateAge.js";

test("calculates age before and on the birthday", () => {
  const today = new Date("2026-12-19T12:00:00.000Z");

  assert.equal(calculateAge("2004-06-23", today), 22);
  assert.equal(calculateAge("2004-12-20", today), 21);
  assert.equal(calculateAge("2004-12-19", today), 22);
});

test("returns null for missing, invalid, or future birthdays", () => {
  const today = new Date("2026-12-19T00:00:00.000Z");

  assert.equal(calculateAge("", today), null);
  assert.equal(calculateAge("2004-02-30", today), null);
  assert.equal(calculateAge("2027-01-01", today), null);
});
