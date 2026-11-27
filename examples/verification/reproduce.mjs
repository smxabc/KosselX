import { execFileSync } from "node:child_process";
import { copyFileSync, cpSync, mkdtempSync, readFileSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const file = (path) => fileURLToPath(new URL(path, import.meta.url));
const cli = file("../../packages/verify/bin/kosselx.cjs");
const workspace = realpathSync(mkdtempSync(join(tmpdir(), "kosselx-verification-example-")));
const project = join(workspace, "demo");

function run(command) {
  process.stderr.write(`kosselx ${command}\n`);
  const message = execFileSync(process.execPath, [cli, command, project], { encoding: "utf8" });
  process.stderr.write(message);
}

try {
  cpSync(file("./demo"), project, { recursive: true });
  copyFileSync(file("../../LICENSE"), join(project, "LICENSE"));
  run("init");
  copyFileSync(file("./example.kosselx.json"), join(project, "kosselx.json"));
  run("validate");
  run("verify");
  run("report");
  process.stdout.write(readFileSync(join(project, "kosselx-report.json"), "utf8"));
} finally {
  rmSync(workspace, { recursive: true, force: true });
}
