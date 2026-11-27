import { loadCatalog, searchProducts, compareProducts, matchRequirements } from "@kosselx/sdk";
const products = await loadCatalog("http://127.0.0.1:4321");
console.log(searchProducts(products, { query: "workshop" }).map((p) => p.name));
console.table(
  compareProducts(products, ["bayline", "fieldnote"]).map((p) => ({ name: p.name, model: p.pricing.model })),
);
const first = matchRequirements(products, { required: ["appointment-booking", "employee-scheduling"] })[0];
console.log({
  product: first.product.name,
  eligible: first.eligible,
  missing: first.missing,
  gaps: first.gaps,
});
