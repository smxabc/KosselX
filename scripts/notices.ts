import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { isBuiltin } from "node:module";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { Metafile } from "esbuild";

interface BrowserChunk {
  file: string;
  modules: string[];
  sha256: string;
}

interface InstalledPackage {
  name: string;
  version: string;
  license: string;
  directory: string;
}

const root = fileURLToPath(new URL("../", import.meta.url));
const marketplace = join(root, "apps", "marketplace");
const websiteDist = join(marketplace, "dist");
const verify = join(root, "packages", "verify");
const cliDist = join(verify, "dist");
const installed = realpathSync(join(root, "node_modules"));
const noticeName = /^(?:licen[cs]e|copying|notice|copyright)(?:$|[-._])/iu;

function readJson<T>(file: string): T {
  return JSON.parse(readFileSync(file, "utf8")) as T;
}

function browserSources(): string[] {
  const chunks = readJson<BrowserChunk[]>(join(marketplace, ".astro", "browser-modules.json"));
  if (!chunks.length) throw new Error("Browser build inventory has no chunks.");
  for (const chunk of chunks) {
    const path = resolve(websiteDist, chunk.file);
    if (!path.startsWith(websiteDist + sep)) throw new Error("Browser chunk path escapes the build directory.");
    const hash = createHash("sha256").update(readFileSync(path)).digest("hex");
    if (hash !== chunk.sha256) throw new Error(`Browser inventory is stale for ${chunk.file}.`);
  }
  return chunks.flatMap(({ modules }) => modules);
}

function cliSources(): string[] {
  const meta = readJson<Metafile>(join(verify, "node_modules", ".cache", "kosselx", "cli-metafile.json"));
  const bundle = readFileSync(join(cliDist, "cli.cjs"));
  const output = meta.outputs["dist/cli.cjs"];
  if (!output || output.bytes !== bundle.length) throw new Error("CLI build metafile does not match the bundle size.");
  const external = output.imports.filter((entry) => entry.external && !isBuiltin(entry.path));
  if (external.length) {
    throw new Error(`Review external CLI runtimes before generating notices: ${external.map(({ path }) => path).join(", ")}.`);
  }
  const modules = Object.entries(output.inputs)
    .filter(([, entry]) => entry.bytesInOutput > 0)
    .map(([path]) => path);
  // esbuild's emitted CommonJS and ESM interop helpers are outside its input table.
  const prelude = bundle.subarray(0, 4096).toString("utf8");
  if (prelude.includes("var __commonJS =") || prelude.includes("var __toESM =")) {
    modules.push(join(installed, "esbuild", "package.json"));
  }
  return modules;
}

function installedPackage(source: string, outputRoot: string): InstalledPackage | undefined {
  if (source.startsWith("\0")) return;
  const path = resolve(outputRoot, source.split("?")[0]);
  if (!path.split(sep).includes("node_modules")) return;

  const file = realpathSync(path);
  if (!file.startsWith(installed + sep)) throw new Error("A runtime module is outside the installed dependencies.");
  for (let directory = dirname(file); directory.startsWith(installed + sep); directory = dirname(directory)) {
    const manifest = join(directory, "package.json");
    if (!existsSync(manifest)) continue;
    const { name, version, license } = readJson<Partial<InstalledPackage>>(manifest);
    if (!name || !version) continue;
    if (!license) throw new Error(`Missing license identifier for ${name}@${version}.`);
    return { name, version, license, directory };
  }
  throw new Error(`No package metadata found for ${source}.`);
}

function createNotice(title: string, sources: string[], buildRoot: string): string {
  const packages = new Map<string, InstalledPackage>();
  for (const source of new Set(sources)) {
    const pkg = installedPackage(source, buildRoot);
    if (pkg) packages.set(`${pkg.name}@${pkg.version}`, pkg);
  }
  const sections = [...packages.entries()].sort(([first], [second]) => first.localeCompare(second, "en"))
    .map(([id, { directory, license }]) => {
      const files = readdirSync(directory, { withFileTypes: true })
        .filter((file) => file.isFile() && noticeName.test(file.name))
        .map(({ name }) => name)
        .sort();
      if (!files.length) throw new Error(`Missing installed license text for ${id}.`);
      const texts = files.map((file) => {
        const text = readFileSync(join(directory, file), "utf8");
        if (!text.trim()) throw new Error(`Empty license text for ${id} (${file}).`);
        return `Source file: ${file}\n\n${text.trimEnd()}\n`;
      });
      return `${id} — ${license}\n\n${texts.join("\n")}`;
    });
  return [
    `KosselX ${title} — Third-party notices`,
    "These notices accompany the third-party code distributed in this build.",
    sections.length ? sections.join("\n----------------------------------------\n\n") : "This build bundles no third-party dependencies.\n",
  ].join("\n\n");
}

const websiteNotice = createNotice("website", browserSources(), marketplace);
const cliNotice = createNotice("Verify CLI", cliSources(), verify);
writeFileSync(join(websiteDist, "third-party-notices.txt"), websiteNotice);
writeFileSync(join(cliDist, "THIRD-PARTY-NOTICES.txt"), cliNotice);
console.log("Third-party notices generated for the website and Verify CLI.");
