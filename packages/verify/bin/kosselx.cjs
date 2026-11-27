#!/usr/bin/env node
"use strict";

const { existsSync } = require("node:fs");
const { join } = require("node:path");
const entry = join(__dirname, "../dist/cli.cjs");

if (existsSync(entry)) {
  const { runCli } = require(entry);
  process.exitCode = runCli(process.argv.slice(2), process);
} else {
  process.stderr.write("Build @kosselx/verify before running kosselx.\n");
  process.exitCode = 1;
}
