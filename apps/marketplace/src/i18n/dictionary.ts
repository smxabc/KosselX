import { readFileSync } from "node:fs";
import type { Dictionary } from "./messages.ts";
import type { Locale } from "./routing.ts";

const source = new URL("./translations/", import.meta.url);

export function readDictionary(locale: Locale, directory = source): Dictionary {
  if (locale === "en") return {};
  let raw: string;
  try {
    raw = readFileSync(new URL(`${locale}.json`, directory), "utf8");
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw error;
  }
  const dictionary: unknown = JSON.parse(raw);
  if (!dictionary || typeof dictionary !== "object" || Array.isArray(dictionary) ||
      Object.values(dictionary).some((value) => typeof value !== "string")) {
    throw new Error(`Invalid translation dictionary for ${locale}.`);
  }
  return dictionary as Dictionary;
}
