import type { APIRoute, GetStaticPaths } from "astro";
import { getProductCommerce } from "@kosselx/protocol/commerce";
import manifestSchema from "@kosselx/protocol/schemas/kosselx.schema.json";
import reportSchema from "@kosselx/protocol/schemas/kosselx-report.schema.json";
import { reviewedReports } from "../../../../scripts/public-reports.ts";
import { marketplaceCheckout, readMarketplaceCatalog } from "../lib/reviewed-catalog";

const artifacts = import.meta.glob<string>("../../../../catalog/evidence/*.json", {
  eager: true,
  query: "?raw",
  import: "default",
});
const manifests = import.meta.glob<string>("../../../../catalog/products/*.json", {
  eager: true,
  query: "?raw",
  import: "default",
});
export const getStaticPaths: GetStaticPaths = () => {
  const catalog = readMarketplaceCatalog();
  const { products, capabilities, categories, evidenceReviews, functionalEvidenceReviews } = catalog;
  const reports = reviewedReports(marketplaceCheckout, catalog);
  const documents = new Map<string, string>();
  const put = (path: string, data: unknown) => documents.set(path, JSON.stringify(data, null, 2) + "\n");
  const api = (payload: Record<string, unknown>) => ({ apiVersion: "1", ...payload });
  put("api/v1/products.json", api({ products }));
  put("api/v1/capabilities.json", api({ capabilities }));
  put("api/v1/categories.json", api({ categories }));
  put("schemas/kosselx.schema.json", manifestSchema);
  put("schemas/kosselx-report.schema.json", reportSchema);
  const offers = products.map((p) => ({
    productId: p.id,
    productVersion: p.version,
    ...getProductCommerce(p),
  }));
  put("api/v1/offers.json", api({ offers }));
  for (const offer of offers) put("api/v1/offers/" + offer.productId + ".json", api({ offer }));
  for (const review of evidenceReviews) {
    const raw = artifacts["../../../../catalog/" + review.artifact];
    if (typeof raw !== "string") throw new Error("Reviewed evidence file unavailable.");
    documents.set(review.artifact, raw);
  }
  for (const product of products) {
    const reviewedArtifacts = evidenceReviews.filter((r) => r.productId === product.id);
    const reviewedFunctionalArtifacts = functionalEvidenceReviews.filter((r) => r.productId === product.id);
    put("api/v1/products/" + product.id + ".json", api({ product }));
    put(
      "api/v1/evidence/" + product.id + ".json",
      api({
        productId: product.id,
        evidence: product.evidence,
        reviewedArtifacts,
        reviewedFunctionalArtifacts,
        verificationReports: reports
          .filter((r) => r.receipt.productId === product.id)
          .map(({ receipt, path }) => ({ ...receipt, path })),
      }),
    );
    const manifest = manifests["../../../../catalog/products/" + product.id + ".json"];
    if (typeof manifest !== "string") throw new Error("Reviewed manifest unavailable.");
    documents.set("manifests/" + product.id + "/kosselx.json", manifest);
  }
  for (const report of reports) documents.set(report.path, report.raw);
  return [...documents].map(([resource, body]) => ({ params: { resource }, props: { body } }));
};
export const GET: APIRoute = ({ props }) =>
  new Response(props.body, {
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
  });
