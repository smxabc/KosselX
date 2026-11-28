import type { APIRoute, GetStaticPaths } from "astro";
import { getProductCommerce } from "@kosselx/protocol/commerce";
import manifestSchema from "@kosselx/protocol/schemas/kosselx.schema.json";
import reportSchema from "@kosselx/protocol/schemas/kosselx-report.schema.json";
import { readCatalog, readPublicCatalogFile } from "../../../../scripts/catalog-lib.ts";
import { reviewedReports } from "../../../../scripts/public-reports.ts";
import { marketplaceCheckout, readMarketplaceCatalog } from "../lib/reviewed-catalog";

export const getStaticPaths: GetStaticPaths = () => {
  const all = readCatalog(marketplaceCheckout);
  const catalog = readMarketplaceCatalog(all);
  const { products, capabilities, categories, evidenceReviews, functionalEvidenceReviews } = catalog;
  const activeIds = new Set(products.map(({ id }) => id));
  const reports = reviewedReports(marketplaceCheckout, all)
    .filter(({ receipt }) => activeIds.has(receipt.productId));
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
    const raw = readPublicCatalogFile(marketplaceCheckout, review.artifact).toString("utf8");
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
    const manifest = readPublicCatalogFile(marketplaceCheckout, "products/" + product.id + ".json").toString("utf8");
    documents.set("manifests/" + product.id + "/kosselx.json", manifest);
  }
  for (const report of reports) documents.set(report.path, report.raw);
  return [...documents].map(([resource, body]) => ({ params: { resource }, props: { body } }));
};
export const GET: APIRoute = ({ props }) =>
  new Response(props.body, {
    headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" },
  });
