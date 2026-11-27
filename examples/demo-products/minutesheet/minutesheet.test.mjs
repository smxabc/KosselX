import { strict as assert } from "node:assert";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { test } from "node:test";

const executable = fileURLToPath(new URL("./minutesheet.mjs", import.meta.url));
const convert = (entries) => spawnSync(process.execPath, [executable], {
  input: JSON.stringify(entries), encoding: "utf8", timeout: 3000,
});

test("combines repeated projects, escapes CSV quotes and sorts the rows", () => {
  const result = convert([{ project: 'Studio, "East"', minutes: 15 }, { project: "Archive", minutes: 5 },
    { project: 'Studio, "East"', minutes: 30 }]);
  assert.equal(result.status, 0);
  assert.equal(result.stdout, 'project,minutes\r\n"Archive",5\r\n"Studio, ""East""",45\r\n');
});
test("accepts an empty list and Unicode project names", () => {
  assert.equal(convert([]).stdout, "project,minutes\r\n");
  assert.equal(convert([{ project: "研发", minutes: 60 }]).stdout, 'project,minutes\r\n"研发",60\r\n');
});
test("rejects malformed entries without producing a partial export", () => {
  for (const row of [{ project: "Sample", minutes: -1 }, { project: "Bad\tline", minutes: 30 },
    { project: "=1+1", minutes: 1 }, { project: "Example", minutes: 1.5 }]) {
    const result = convert([{ project: "A", minutes: 5 }, row]);
    assert.equal(result.status, 1);
    assert.equal(result.stdout, "");
  }
});
