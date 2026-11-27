import { createHash } from "node:crypto";
import { lstatSync, readFileSync, realpathSync } from "node:fs";
import { join } from "node:path";
import { validateReport, type VerificationReport } from "@kosselx/protocol";
import { z } from "zod";
import type { readCatalog } from "./catalog-lib.ts";

const digest = z.string().regex(/^[a-f0-9]{64}$/u);
const ledger = z
  .array(
    z.strictObject({
      productId: z
        .string()
        .max(80)
        .regex(/^[a-z0-9]+(?:[.-][a-z0-9]+)*$/u),
      productVersion: z.string().max(80),
      manifestSha256: digest,
      reportSha256: digest,
    }),
  )
  .max(500);

export function reviewedReports(root: string, catalog: ReturnType<typeof readCatalog>) {
  const directory = join(root, "catalog/reports");
  const directoryStat = lstatSync(directory, { throwIfNoEntry: false });
  if (!directoryStat) return [];
  if (!directoryStat.isDirectory() || realpathSync(directory) !== directory)
    throw new Error("Invalid public report directory.");
  const utf8 = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  function read(filename: string) {
    const path = join(directory, filename);
    const file = lstatSync(path);
    if (!file.isFile() || file.size > 128 * 1024 || realpathSync(path) !== path)
      throw new Error("Invalid public report file.");
    return readFileSync(path);
  }
  const entries = ledger.parse(JSON.parse(utf8.decode(read("reviewed.json"))));
  const seen = new Set<string>();
  return entries.map((receipt) => {
    const { productId, productVersion } = receipt;
    const product = catalog.products.find((p) => p.id === productId && p.version === productVersion);
    if (
      seen.has(productId) ||
      !product ||
      catalog.approvals.find((r) => r.id === productId)?.sha256 !== receipt.manifestSha256
    )
      throw new Error("Report approval does not match the reviewed manifest.");
    seen.add(productId);
    const bytes = read(productId + ".json");
    if (createHash("sha256").update(bytes).digest("hex") !== receipt.reportSha256)
      throw new Error("Public report changed after review.");
    const raw = utf8.decode(bytes);
    const report = JSON.parse(raw) as VerificationReport;
    if (
      !validateReport(report).ok ||
      report.productId !== productId ||
      report.productVersion !== productVersion ||
      (report.commit && product.repository && report.commit !== product.repository.commit)
    )
      throw new Error("Public report scope mismatch.");
    return { receipt, path: "reports/" + productId + ".json", raw };
  });
}
