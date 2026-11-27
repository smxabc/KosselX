import type { APIRoute, GetStaticPaths } from "astro";
import { products, categories, capabilities } from "../lib/catalog";
import manifestSchema from "@kosselx/protocol/schemas/kosselx.schema.json";
import reportSchema from "@kosselx/protocol/schemas/kosselx-report.schema.json";

import reviews from "../../../../catalog/evidence/reviewed.json";
const artifacts = import.meta.glob("../../../../catalog/evidence/*.json", { eager: true, import: "default" });

export const getStaticPaths: GetStaticPaths = () => {
  const api = (payload: Record<string, unknown>) => ({ apiVersion: "1", ...payload });
  const documents = new Map<string, unknown>([
    ["api/v1/products.json", api({ products })],
    ["api/v1/capabilities.json", api({ capabilities })],
    ["api/v1/categories.json", api({ categories })],
    ["schemas/kosselx.schema.json", manifestSchema],
    ["schemas/kosselx-report.schema.json", reportSchema],
  ]);
  for (const review of reviews)
    documents.set(review.artifact, artifacts["../../../../catalog/" + review.artifact]);
  for (const product of products) {
    documents.set("api/v1/products/" + product.id + ".json", api({ product }));
    documents.set(
      "api/v1/evidence/" + product.id + ".json",
      api({ productId: product.id, evidence: product.evidence }),
    );
    documents.set("manifests/" + product.id + "/kosselx.json", product);
  }
  return [...documents].map(([resource, document]) => ({ params: { resource }, props: { document } }));
};
export const GET: APIRoute = ({ props }) =>
  new Response(JSON.stringify(props.document, null, 2) + "\n", {
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
  });
