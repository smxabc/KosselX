import { deepEqual, throws } from "node:assert/strict";
import { test } from "node:test";
import { exportNotes } from "./export.mjs";

test("exports the supplied notes in order", () => {
  const notes = ["First note", "Second note"];
  deepEqual(JSON.parse(exportNotes(notes)), { notes });
});

test("rejects non-string entries", () => {
  throws(() => exportNotes([42]), TypeError);
});
