import { afterEach, expect, it, vi } from "vitest";
import { loadCatalog, loadProduct } from "@kosselx/sdk";
import { readCatalog } from "../scripts/catalog-lib.ts";

const { products } = readCatalog();
const origin = "https://catalog.example";
afterEach(() => vi.unstubAllGlobals());
it("refuses unknown API versions, invalid items, duplicates and wrong detail IDs", async () => {
  for (const input of [
    { apiVersion: "2", products },
    { apiVersion: "1", products: [{}] },
    { apiVersion: "1", products: [products[0], products[0]] },
  ]) {
    vi.stubGlobal("fetch", async () => Response.json(input));
    await expect(loadCatalog(origin)).rejects.toThrow();
  }
  vi.stubGlobal("fetch", async () => Response.json({ apiVersion: "1", product: products[0] }));
  await expect(loadProduct(origin, "other")).rejects.toThrow("Product ID mismatch");
});
it("stops large streamed responses and rejects disallowed origins before transport", async () => {
  const fetcher = vi.fn(async () => new Response(new Uint8Array(4 * 1024 * 1024 + 1)));
  vi.stubGlobal("fetch", fetcher);
  await expect(loadCatalog("http://example.org")).rejects.toThrow("HTTPS");
  expect(fetcher).not.toHaveBeenCalled();
  await expect(loadCatalog(origin)).rejects.toThrow("exceeds");
  expect(fetcher.mock.calls).toHaveLength(1);
});
