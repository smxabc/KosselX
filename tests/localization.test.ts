import { describe, expect, it } from "vitest";
import { localizeHtml } from "../apps/marketplace/src/i18n/html.ts";
import { translated } from "../apps/marketplace/src/i18n/messages.ts";
import { localizedPath } from "../apps/marketplace/src/i18n/routing.ts";

describe("marketplace localization", () => {
  it("preserves parameters and anchors and leaves resource paths global", () => {
    expect(localizedPath("/de/compare/?product=bayline&product=ledgerleaf#results", "fr"))
      .toBe("/fr/compare/?product=bayline&product=ledgerleaf#results");
    expect(localizedPath("/zh/", "en")).toBe("/");
    expect(localizedPath("/manifests/bayline/kosselx.json", "de")).toBe("/manifests/bayline/kosselx.json");
    expect(localizedPath("/api/v1/products.json?q=x", "es")).toBe("/api/v1/products.json?q=x");
    expect(localizedPath("//example.org/path", "fr")).toBe("//example.org/path");
    expect(localizedPath("#main", "fr")).toBe("#main");
  });

  it("uses English fallback when a translation loses a variable", () => {
    expect(translated({ "Found {count}": "Gefunden" }, "Found {count}", { count: 5 })).toBe("Found 5");
    expect(translated({ "Found {count}": "{count} gefunden" }, "Found {count}", { count: 5 })).toBe("5 gefunden");
  });

  it("rewrites rich text without injecting HTML or modifying field values", () => {
    const original = `<!doctype html><html lang="en"><head>
      <title>Guide · KosselX</title><link rel="canonical" href="https://example.org/docs/">
      </head><body>
      <p>See <a href="/compare/?product=bayline&amp;product=ledgerleaf#results">Compare</a> or run <code>pnpm check</code>.</p>
      <noscript><p>JavaScript unavailable</p></noscript>
      <a href="/schemas/kosselx.schema.json">Schema</a>
      <input name="id" value="bayline" placeholder="Product identifier">
      <form action="/explore/"><input name="q"></form>
      <p translate="no">Fictional product description</p>
      </body></html>`;
    const rendered = localizeHtml(original, {
      locale: "de",
      pathname: "/docs/",
      origin: "https://example.org",
      dictionary: {
        Guide: "Anleitung",
        Compare: "Vergleich",
        "See {1} or run {2}.": "{2} ausführen oder {1} öffnen.",
        "pnpm check": "unwanted",
        "JavaScript unavailable": "JavaScript deaktiviert",
        "Product identifier": '<img src=x onerror="bad()">',
        "Fictional product description": "unwanted",
      },
    });
    expect(rendered).toContain('<html lang="de"');
    expect(rendered).toContain("Anleitung · KosselX");
    expect(rendered).toContain('<link rel="canonical" href="https://example.org/de/docs/">');
    expect(rendered).toContain('hreflang="zh-Hans" href="https://example.org/zh/docs/"');
    expect(rendered).toContain('<code>pnpm check</code> ausführen oder <a href="/de/compare/?product=bayline&amp;product=ledgerleaf#results">Vergleich</a> öffnen.');
    expect(rendered).toContain("<noscript><p>JavaScript deaktiviert</p></noscript>");
    expect(rendered).toContain('href="/schemas/kosselx.schema.json"');
    expect(rendered).toContain('value="bayline"');
    expect(rendered).toContain('<form action="/de/explore/">');
    expect(rendered).toContain('onerror=&quot;bad()&quot;');
    expect(rendered).not.toContain('onerror="bad()"');
    expect(rendered).toContain("Fictional product description");
    expect(rendered).not.toContain("unwanted");
  });
});
