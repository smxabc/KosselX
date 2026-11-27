import type { Product } from "@kosselx/protocol";
import { capabilityName } from "../lib/catalog";
import { rightsTypes } from "../lib/commerce";
import { activeLocale, dateText, localeList, translate } from "./runtime.ts";
import { htmlLanguage } from "./routing.ts";

export function displayPrice(pricing: Product["pricing"]): string {
  if (pricing.model === "free") return translate("Free");
  if (pricing.model === "contact") return translate("Price on request");
  if (pricing.model === "open-source") return translate("Open source");
  if (pricing.amount === undefined || !pricing.currency) return translate("Price on request");
  const amount = new Intl.NumberFormat(htmlLanguage(activeLocale()), {
    style: "currency",
    currency: pricing.currency,
  }).format(pricing.amount);
  if (pricing.model === "monthly") return translate("{amount} / month", { amount });
  if (pricing.model === "annual") return translate("{amount} / year", { amount });
  if (pricing.model === "one-time") return translate("{amount} one-time", { amount });
  return translate("{amount} for source acquisition", { amount });
}

export function displayMatcherMessage(message: string): string {
  const rights = /^Rights type (matches|missing or unknown): (software-license|subscription|project-acquisition)$/u.exec(message);
  if (rights) {
    const type = translate(rightsTypes[rights[2] as keyof typeof rightsTypes]);
    return rights[1] === "matches"
      ? translate("Rights type matches: {type}", { type })
      : translate("Rights type missing or unknown: {type}", { type });
  }
  if (activeLocale() === "en") return message;
  const capability = /^(Required|Optional) capability (declared|missing): (.+)$/u.exec(message);
  if (capability) {
    const value = translate(capabilityName(capability[3]));
    if (capability[2] === "missing") return translate("Required capability missing: {capability}", { capability: value });
    return capability[1] === "Required"
      ? translate("Required capability declared: {capability}", { capability: value })
      : translate("Optional capability declared: {capability}", { capability: value });
  }
  const constraint = /^(Deployment|Hosting|License|Technology|Support) (matches|missing or unknown): (.+)$/u.exec(message);
  if (constraint) {
    const values = { field: translate(constraint[1]), value: translate(constraint[3]) };
    return constraint[2] === "matches"
      ? translate("{field} matches: {value}", values)
      : translate("{field} missing or unknown: {value}", values);
  }
  const evidence = /^Functional evidence missing for: (.+)$/u.exec(message);
  if (evidence) {
    const names = evidence[1].split(", ").map((id) => translate(capabilityName(id)));
    return translate("Functional evidence missing for: {capabilities}", { capabilities: localeList(names) });
  }
  const evidenceRecord = /^([a-z-]+): ([a-z0-9-]+) — (.+)$/u.exec(message);
  if (evidenceRecord) {
    return translate("{kind}: {id} — {summary}", {
      kind: translate(evidenceRecord[1]),
      id: evidenceRecord[2],
      summary: translate(evidenceRecord[3]),
    });
  }
  const date = /^Manifest updated (\d{4}-\d{2}-\d{2})\.$/u.exec(message);
  if (date) return translate("Manifest updated {date}.", { date: dateText(date[1]) });
  if (message === "Declared software price fits budget (recurring rates compared over 12 months).") {
    return translate("Declared software price fits budget (recurring rates compared over 12 months).");
  }
  if (message === "Budget is exceeded or cannot be confirmed from the declared price, currency and billing model.") {
    return translate("Budget is exceeded or cannot be confirmed from the declared price, currency and billing model.");
  }
  return translate(message);
}
