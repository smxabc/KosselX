import type { Product } from "@kosselx/protocol";

async function readResource(origin: string, path: string): Promise<Record<string, unknown>> {
  const base = new URL(origin);
  const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(base.hostname);
  if (
    (base.protocol !== "https:" && !(base.protocol === "http:" && loopback)) ||
    base.username ||
    base.password
  )
    throw new Error("Use an HTTPS catalog origin or local loopback.");
  const response = await fetch(new URL(path, base.origin), {
    credentials: "omit",
    redirect: "error",
    signal: AbortSignal.timeout(10000),
  });
  if (!response.ok || !response.body) throw new Error("Catalog resource unavailable.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let size = 0,
    json = "";
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 4 * 1024 * 1024) {
        await reader.cancel();
        throw new Error("Catalog exceeds 4 MiB.");
      }
      json += decoder.decode(value, { stream: true });
    }
  } finally {
    reader.releaseLock();
  }
  const data: unknown = JSON.parse(json + decoder.decode());
  if (!data || typeof data !== "object" || !("apiVersion" in data) || data.apiVersion !== "1")
    throw new Error("Unsupported catalog API.");
  return data as Record<string, unknown>;
}
async function checked(value: unknown): Promise<Product> {
  const { validateProduct } = await import("@kosselx/protocol");
  if (!validateProduct(value).ok) throw new Error("Invalid product in catalog.");
  return value as Product;
}
export async function loadCatalog(origin: string) {
  const { products } = await readResource(origin, "/api/v1/products.json");
  if (!Array.isArray(products) || products.length > 500) throw new Error("Invalid catalog size.");
  const list = await Promise.all(products.map(checked));
  if (new Set(list.map((p) => p.id)).size !== list.length) throw new Error("Duplicate product in catalog.");
  return list;
}
export async function loadProduct(origin: string, id: string) {
  if (!/^[a-z0-9][a-z0-9.-]{0,79}$/.test(id)) throw new Error("Invalid product ID.");
  const { product } = await readResource(origin, "/api/v1/products/" + encodeURIComponent(id) + ".json");
  const result = await checked(product);
  if (result.id !== id) throw new Error("Product ID mismatch.");
  return result;
}
