import { stdin, stdout, stderr } from "node:process";

const limit = 128 * 1024;
const quote = (text) => '"' + text.replaceAll('"', '""') + '"';

async function run() {
  const chunks = [];
  let bytes = 0;
  for await (const chunk of stdin) {
    bytes += chunk.length;
    if (bytes > limit) throw new Error("Input exceeds 128 KiB.");
    chunks.push(chunk);
  }
  let entries;
  try {
    entries = JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)));
  } catch {
    throw new Error("Expected a UTF-8 JSON array.");
  }
  if (!Array.isArray(entries) || entries.length > 1000) throw new Error("Expected at most 1000 time entries.");
  const totals = new Map();
  for (const row of entries) {
    if (!row || typeof row.project !== "string" || row.project.length > 120 ||
        !/^[\p{L}\p{N}][^\p{Cc}]*$/u.test(row.project) ||
        !Number.isSafeInteger(row.minutes) || row.minutes < 1 || row.minutes > 1440) {
      throw new Error("Each entry needs a project beginning with a letter or number and 1–1440 whole minutes.");
    }
    totals.set(row.project, (totals.get(row.project) ?? 0) + row.minutes);
  }
  const rows = [...totals.keys()].sort().map((project) => quote(project) + "," + totals.get(project));
  stdout.write(["project,minutes", ...rows].join("\r\n") + "\r\n");
}

run().catch((error) => {
  stderr.write(error.message + "\n");
  process.exitCode = 1;
});
