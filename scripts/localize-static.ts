import { mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { readDictionary } from "../apps/marketplace/src/i18n/dictionary.ts";
import { localizeHtml } from "../apps/marketplace/src/i18n/html.ts";
import { localeFromPath, locales, localizedPath } from "../apps/marketplace/src/i18n/routing.ts";

const translations = new URL("../apps/marketplace/src/i18n/translations/", import.meta.url);

export function localizeStatic(directory: URL, origin?: string): void {
  const dist = fileURLToPath(directory);
  const pages = readdirSync(dist, { withFileTypes: true, recursive: true })
    .filter((entry) => entry.isFile() && (entry.name === "index.html" || entry.name === "404.html"))
    .map((entry) => relative(dist, join(entry.parentPath, entry.name)))
    .filter((file) => localeFromPath(`/${file.split(sep).join("/")}`) === "en")
    .sort();
  if (!pages.length) throw new Error("No source pages were found for localization.");
  const dictionaries = new Map(locales.map((locale) => [locale, readDictionary(locale, translations)]));
  for (const file of pages) {
    const source = readFileSync(join(dist, file), "utf8");
    const indexable = file !== "404.html";
    const base = `/${file.split(sep).join("/").replace(/(?:index|404)\.html$/u, "")}`;
    for (const locale of locales) {
      const path = join(dist, localizedPath(base, locale), indexable ? "index.html" : "404.html");
      const output = localizeHtml(source, { locale, pathname: base, origin, dictionary: dictionaries.get(locale), indexable });
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, output);
    }
  }
}
