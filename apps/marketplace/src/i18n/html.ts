import { defaultTreeAdapter as tree, type DefaultTreeAdapterTypes as Nodes, html, parse, serialize } from "parse5";
import { type Dictionary, lookup, phraseKey, translated } from "./messages.ts";
import { htmlLanguage, type Locale, localeNames, locales, localizedPath } from "./routing.ts";

type Element = Nodes.Element;
type Node = Nodes.ChildNode;
type Visitor = (phrase: string, kind: "text" | "rich" | "attribute") => void;

const attributes = new Set(["alt", "title", "aria-label", "aria-description", "placeholder", "data-notice"]);
const rawTags = new Set(["code", "pre", "script", "style", "svg", "template"]);
const richParents = new Set(["p", "li", "h1", "h2", "h3", "h4", "small", "dd", "dt", "label", "summary"]);
const inlineTags = new Set(["a", "abbr", "b", "br", "code", "em", "i", "kbd", "span", "strong", "svg"]);

function attr(element: Element, name: string): string | undefined {
  return element.attrs.find((attribute) => attribute.name === name)?.value;
}

function setAttr(element: Element, name: string, value?: string): void {
  element.attrs = element.attrs.filter((attribute) => attribute.name !== name);
  if (value !== undefined) element.attrs.push({ name, value });
}

function textNode(node: Node): node is Nodes.TextNode {
  return tree.isTextNode(node);
}

function preserveSpace(text: string, value: string): string {
  return (text.match(/^\s*/u)?.[0] ?? "") + value + (text.match(/\s*$/u)?.[0] ?? "");
}

function applyText(text: string, dictionary: Dictionary, visit?: Visitor, kind: "text" | "attribute" = "text"): string {
  const key = phraseKey(text);
  if (!key) return text;
  visit?.(key, kind);
  const mapped = lookup(dictionary, key);
  if (mapped) return preserveSpace(text, mapped);
  // OpenGraph titles and document titles share the underlying page title.
  const branded = /^(.*?) · KosselX$/u.exec(key);
  if (branded) {
    visit?.(branded[1], kind);
    const title = lookup(dictionary, branded[1]);
    if (title) return preserveSpace(text, `${title} · KosselX`);
  }
  // Keep the underlying taxonomy text available when a future catalog item is added.
  const label = /^(.*?) priority$/u.exec(key);
  if (kind === "attribute" && label) {
    visit?.("{capability} priority", kind);
    if (lookup(dictionary, "{capability} priority")) {
      return translated(dictionary, "{capability} priority", { capability: translated(dictionary, label[1]) });
    }
  }
  const count = /^(\d+) (products?)$/u.exec(key);
  if (count) {
    const template = `{count} ${count[2]}`;
    visit?.(template, kind);
    if (lookup(dictionary, template)) return translated(dictionary, template, { count: count[1] });
  }
  return text;
}

function translatedRich(element: Element, dictionary: Dictionary, visit?: Visitor): boolean {
  if (!richParents.has(element.tagName) || !element.childNodes.some((node) => textNode(node) && phraseKey(node.value))) return false;
  const children = element.childNodes.filter(tree.isElementNode);
  if (!children.length || children.some((node) => !inlineTags.has(node.tagName))) return false;
  const body = element.childNodes.map((node) => {
    if (textNode(node)) return node.value;
    const index = tree.isElementNode(node) ? children.indexOf(node) : -1;
    return index === -1 ? "" : `{${index + 1}}`;
  }).join("");
  const key = phraseKey(body);
  visit?.(key, "rich");
  const replacement = lookup(dictionary, key);
  if (!replacement) return false;
  const parts = replacement.split(/(\{\d+\})/gu);
  const references = parts.filter((part) => /^\{\d+\}$/u.test(part)).map((part) => Number(part.slice(1, -1)));
  if (references.length !== children.length || new Set(references).size !== children.length ||
      references.some((number) => number < 1 || number > children.length)) return false;

  element.childNodes = parts.flatMap((part): Node[] => {
    if (/^\{\d+\}$/u.test(part)) return [children[Number(part.slice(1, -1)) - 1]];
    return part ? [{ nodeName: "#text", parentNode: element, value: part }] : [];
  });
  return true;
}

interface Options {
  locale: Locale;
  pathname: string;
  origin?: string;
  search?: string;
  dictionary?: Dictionary;
  visit?: Visitor;
  indexable?: boolean;
}

export function localizeHtml(source: string, { locale, pathname, origin, search = "", dictionary = {}, visit, indexable = true }: Options): string {
  const doc = parse(source, { scriptingEnabled: false });
  const page = doc.childNodes.find(tree.isElementNode);
  if (!page) return source;
  const head = page.childNodes.find((node): node is Element => tree.isElementNode(node) && node.tagName === "head");
  setAttr(page, "lang", htmlLanguage(locale));
  if (head) {
    head.childNodes = head.childNodes.filter((node) =>
      !tree.isElementNode(node) || node.tagName !== "link" ||
      (attr(node, "rel") !== "canonical" && !(attr(node, "rel") === "alternate" && attr(node, "hreflang"))));
    if (indexable) {
      const canonical = origin ?? "";
      tree.appendChild(head, tree.createElement("link", html.NS.HTML, [
        { name: "rel", value: "canonical" }, { name: "href", value: canonical + localizedPath(pathname, locale) },
      ]));
      for (const language of [...locales, "x-default"] as const) {
        tree.appendChild(head, tree.createElement("link", html.NS.HTML, [
          { name: "rel", value: "alternate" },
          { name: "hreflang", value: language === "x-default" ? language : htmlLanguage(language) },
          { name: "href", value: canonical + localizedPath(pathname, language === "x-default" ? "en" : language) },
        ]));
      }
    }
  }

  function visitNode(node: Node, allowTranslation: boolean): void {
    if (textNode(node)) {
      if (allowTranslation) node.value = applyText(node.value, dictionary, visit);
      return;
    }
    if (!tree.isElementNode(node)) return;
    const localeOption = locales.find((value) => value === attr(node, "data-locale-link"));
    if (attr(node, "data-locale-name") !== undefined) {
      setAttr(node, "lang", htmlLanguage(locale));
      node.childNodes = [{ nodeName: "#text", value: localeNames[locale], parentNode: node }];
      return;
    }
    if (localeOption) {
      setAttr(node, "data-locale-current", localeOption === locale ? "" : undefined);
      if (node.tagName === "option") setAttr(node, "selected", localeOption === locale ? "" : undefined);
      if (node.tagName === "a") {
        setAttr(node, "href", localizedPath(pathname + search, localeOption));
        setAttr(node, "aria-current", localeOption === locale ? "page" : undefined);
      }
    } else if (node.tagName === "a") {
      const href = attr(node, "href");
      if (href) setAttr(node, "href", localizedPath(href, locale));
    } else if (node.tagName === "form" && ["", "get"].includes((attr(node, "method") ?? "").toLowerCase())) {
      const action = attr(node, "action");
      if (action) setAttr(node, "action", localizedPath(action, locale));
    }
    if (attr(node, "data-localized-card") !== undefined) {
      const field = node.tagName === "img" ? "src" : "href";
      const path = attr(node, field);
      if (path?.startsWith("/cards/en/")) setAttr(node, field, path.replace("/cards/en/", `/cards/${locale}/`));
    }
    const canTranslate = allowTranslation && attr(node, "translate") !== "no" && !localeOption;
    let richReplaced = false;
    if (canTranslate) {
      for (const field of node.attrs) {
        const isDescription = node.tagName === "meta" && field.name === "content" &&
          (attr(node, "name") === "description" ||
            ["og:title", "og:description"].includes(attr(node, "property") ?? "") ||
            ["description", "category"].includes(attr(node, "itemprop") ?? ""));
        if (attributes.has(field.name) || isDescription) {
          field.value = applyText(field.value, dictionary, visit, "attribute");
        }
      }
      if (!rawTags.has(node.tagName)) richReplaced = translatedRich(node, dictionary, visit);
    }
    if (rawTags.has(node.tagName)) return;
    for (const child of node.childNodes) {
      if (richReplaced && textNode(child)) continue;
      visitNode(child, canTranslate);
    }
  }

  visitNode(page, true);
  return serialize(doc, { scriptingEnabled: false });
}
