import { defineMiddleware } from "astro:middleware";
import { readDictionary } from "./i18n/dictionary.ts";
import { localizeHtml } from "./i18n/html.ts";
import { isPagePath, localeFromPath, unlocalizedPath } from "./i18n/routing.ts";

export const onRequest = defineMiddleware(async (context, next) => {
  const url = context.url;
  const source = unlocalizedPath(url.pathname);
  if (!import.meta.env.DEV || context.request.method !== "GET" || !isPagePath(source)) return next();

  const locale = localeFromPath(url.pathname);
  const target = new URL(url);
  target.pathname = source;
  const response = locale === "en" ? await next() : await next(target);
  if (!response.headers.get("content-type")?.startsWith("text/html")) return response;

  const headers = new Headers(response.headers);
  headers.delete("content-length");
  return new Response(localizeHtml(await response.text(), {
    locale,
    pathname: source,
    search: url.search,
    origin: context.site?.origin,
    dictionary: readDictionary(locale),
    indexable: response.ok,
  }), { status: response.status, statusText: response.statusText, headers });
});
