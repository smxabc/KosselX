export const locales = ["en", "de", "es", "fr", "zh"] as const;
export type Locale = (typeof locales)[number];
export const localeNames: Record<Locale, string> = {
  en: "English", de: "Deutsch", es: "Español", fr: "Français", zh: "简体中文",
};

export function localeFromPath(pathname: string): Locale {
  const first = pathname.split("/")[1];
  return locales.find((locale) => locale !== "en" && locale === first) ?? "en";
}

export function unlocalizedPath(path: string): string {
  const locale = localeFromPath(path);
  return locale === "en" ? path : path.slice(locale.length + 1) || "/";
}

export function isPagePath(pathname: string): boolean {
  return pathname.startsWith("/") && !pathname.startsWith("//") &&
    !/^\/(?:_|@|\.|api(?:\/|$)|schemas(?:\/|$)|manifests(?:\/|$)|evidence(?:\/|$)|src(?:\/|$))/u.test(pathname) &&
    !/\.[^/]+\/?$/u.test(pathname);
}

export function localizedPath(path: string, locale: Locale): string {
  const suffixAt = path.search(/[?#]/u);
  const pathname = suffixAt === -1 ? path : path.slice(0, suffixAt);
  const suffix = suffixAt === -1 ? "" : path.slice(suffixAt);
  const base = unlocalizedPath(pathname);
  if (!isPagePath(base)) return path;
  const canonical = base.endsWith("/") ? base : `${base}/`;
  return (locale === "en" ? canonical : `/${locale}${canonical}`) + suffix;
}

export function htmlLanguage(locale: Locale): string {
  return locale === "zh" ? "zh-Hans" : locale;
}
