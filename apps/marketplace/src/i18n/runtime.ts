import { type Dictionary, type Substitutions, translated } from "./messages.ts";
import { htmlLanguage, type Locale, localeFromPath } from "./routing.ts";

export { localeFromPath, locales, localizedPath, type Locale } from "./routing.ts";

const loaders = import.meta.glob<Dictionary>("./translations/*.json", { import: "default" });
const dictionaries = new Map<Locale, Dictionary>();

export function activeLocale(): Locale {
  return typeof location === "undefined" ? "en" : localeFromPath(location.pathname);
}

export async function loadTranslations(locale = activeLocale()): Promise<void> {
  const load = loaders[`./translations/${locale}.json`];
  if (!load || dictionaries.has(locale)) return;
  try {
    dictionaries.set(locale, await load());
  } catch {
    // Browsing controls still work when an optional language chunk is unavailable.
  }
}

export function translate(english: string, values?: Substitutions, locale = activeLocale()): string {
  return translated(dictionaries.get(locale) ?? {}, english, values);
}

export function numberText(value: number): string {
  return new Intl.NumberFormat(htmlLanguage(activeLocale())).format(value);
}

export function localeList(values: string[]): string {
  return new Intl.ListFormat(htmlLanguage(activeLocale())).format(values);
}

export function dateText(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat(htmlLanguage(activeLocale()), {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(date);
}
