import { readCatalog } from "./catalog-lib.ts";
const { products, categories, capabilities } = readCatalog();
console.log(
  "Reviewed catalog:",
  products.length,
  "products,",
  categories.length,
  "categories,",
  capabilities.length,
  "capabilities.",
);
