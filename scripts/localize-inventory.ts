import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";
import { localizeHtml } from "../apps/marketplace/src/i18n/html.ts";
import { type Dictionary, phraseKey } from "../apps/marketplace/src/i18n/messages.ts";
import { localeFromPath } from "../apps/marketplace/src/i18n/routing.ts";
import { readCatalog } from "./catalog-lib.ts";

const root = fileURLToPath(new URL("../", import.meta.url));
const app = join(root, "apps", "marketplace");
const dist = join(app, "dist");
const phrases = new Map<string, Set<string>>();
const add = (phrase: string, provenance: string) => {
  const key = phraseKey(phrase);
  if (!key) return;
  const sources = phrases.get(key) ?? new Set();
  sources.add(provenance);
  phrases.set(key, sources);
};
if (!existsSync(join(dist, "index.html"))) throw new Error("Build the marketplace before extracting the inventory.");
for (const entry of readdirSync(dist, { withFileTypes: true, recursive: true })) {
  if (!entry.isFile() || !["index.html", "404.html"].includes(entry.name)) continue;
  const file = join(entry.parentPath, entry.name);
  const path = `/${relative(dist, file).replace(/index\.html$/u, "")}`;
  if (localeFromPath(path) !== "en") continue;
  localizeHtml(readFileSync(file, "utf8"), {
    locale: "en", pathname: path,
    visit: (phrase, kind) => add(phrase, `${path} ${kind}`),
  });
}

const catalog = readCatalog(root);
for (const { id, name, description } of [...catalog.categories, ...catalog.capabilities]) {
  add(name, `taxonomy ${id}`);
  add(description, `taxonomy ${id}`);
}
for (const product of catalog.products) {
  for (const text of [
    product.description, ...product.deployment.modes, ...product.deployment.hosting, ...product.support.channels,
    ...product.capabilities.map((capability) => capability.description),
    ...product.evidence.map((evidence) => evidence.summary),
  ]) add(text, `product ${product.id}`);
}

for (const field of ["Deployment", "Hosting", "License", "Technology", "Support",
  "supported", "planned", "unsupported", "metadata", "static", "developer-functional", "independent-functional"]) {
  add(field, "dynamic display vocabulary");
}

for (const directory of ["scripts", "i18n"]) {
  for (const entry of readdirSync(join(app, "src", directory), { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".ts")) continue;
    const path = join(app, "src", directory, entry.name);
    const source = ts.createSourceFile(path, readFileSync(path, "utf8"), ts.ScriptTarget.ESNext, true);
    function inspect(node: ts.Node): void {
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === "translate") {
        const key = node.arguments[0];
        if (key && ts.isStringLiteralLike(key)) add(key.text, `${directory}/${entry.name} dynamic`);
      }
      ts.forEachChild(node, inspect);
    }
    inspect(source);
  }
}

const missing = process.argv.find((value) => value.startsWith("--missing="))?.slice("--missing=".length);
if (missing && !["de", "es", "fr", "zh"].includes(missing)) throw new Error("Unknown translation locale.");
const dictionaryPath = join(app, "src/i18n/translations", `${missing}.json`);
const dictionary: Dictionary = missing && existsSync(dictionaryPath) ? JSON.parse(readFileSync(dictionaryPath, "utf8")) : {};
const rows = [...phrases].filter(([key]) => !Object.hasOwn(dictionary, key))
  .sort(([first], [second]) => first.localeCompare(second, "en"));
if (process.argv.includes("--json")) {
  process.stdout.write(`${JSON.stringify(Object.fromEntries(rows.map(([key]) => [key, ""])), null, 2)}\n`);
} else {
  for (const [key, provenance] of rows) {
    process.stdout.write(`${JSON.stringify(key)}\t${[...provenance].sort().join(", ")}\n`);
  }
}
