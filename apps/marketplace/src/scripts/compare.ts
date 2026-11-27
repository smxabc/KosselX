import { compareProducts } from '@kosselx/sdk/search';
import type { Product } from '@kosselx/protocol';
import { getProductCommerce } from '@kosselx/protocol/commerce';
import { displayPrice } from '../i18n/display';
import { activeLocale, loadTranslations, localeList, localizedPath, numberText, translate } from '../i18n/runtime';
import { capabilityName, categoryName, products } from '../lib/catalog';
import { rightsDisclosures, rightsTypes } from '../lib/commerce';
import { site } from '../lib/site';
import { downloadJson } from './download';

await loadTranslations();

const form = document.querySelector<HTMLFormElement>('#compare-form');
const table = document.querySelector<HTMLTableElement>('#comparison-table');
const selection = document.querySelectorAll<HTMLInputElement>('#compare-form input[name=product]');
const status = document.querySelector<HTMLElement>('#comparison-status');
const disclosure = document.querySelector<HTMLElement>('#comparison-disclosure');
const download = document.querySelector<HTMLButtonElement>('#download-comparison');

const renderList = (items: string[]) => {
  if (!items.length) return translate('Unspecified');
  return activeLocale() === 'en' ? items.join(', ') : localeList(items.map((item) => translate(item)));
};
const fields: [string, (product: Product) => string][] = [
  ['Category', ({ category }) => translate(categoryName(category))],
  ['Publisher', ({ publisher }) => publisher.name],
  ['Version', ({ version }) => version],
  ['Price', ({ pricing }) => displayPrice(pricing)],
  ['Rights type', (product) => translate(rightsTypes[getProductCommerce(product).rights.type])],
  ['Rights disclosure', (product) => translate(rightsDisclosures[getProductCommerce(product).rights.status])],
  ['License', ({ licensing }) => licensing.id],
  ['Deployment', ({ deployment }) => renderList(deployment.modes)],
  ['Hosting', ({ deployment }) => renderList(deployment.hosting)],
  ['Technologies', ({ technologies }) => renderList(technologies)],
  ['Support', ({ support }) => renderList(support.channels)],
  ['Capabilities', ({ capabilities }) => renderList(capabilities.map(({ id, status }) =>
    translate('{capability} ({status})', { capability: translate(capabilityName(id)), status: translate(status) })))],
  ['Evidence', ({ evidence }) => renderList(evidence.map(({ kind, summary }) =>
    translate('{kind}: {summary}', { kind: translate(kind), summary: translate(summary) })))],
];

if (form && table?.tHead && table.tBodies[0] && table.parentElement && status && download && disclosure) {
  const head = table.tHead;
  const body = table.tBodies[0];
  const region = table.parentElement;
  const resultStatus = status;
  const rightsNotice = disclosure;
  const downloadButton = download;
  let selected: Product[] = [];

  function render(updateUrl = true) {
    const ids = [...selection].filter(({ checked }) => checked).map(({ value }) => value);
    selected = compareProducts(products, ids);
    for (const checkbox of selection) checkbox.disabled = ids.length === 8 && !checkbox.checked;
    if (updateUrl) {
      const params = new URLSearchParams();
      for (const id of ids) params.append('product', id);
      const target = new URL(location.href);
      target.search = params.toString();
      history.replaceState(null, '', target);
    }
    head.replaceChildren();
    body.replaceChildren();
    region.hidden = selected.length < 2;
    rightsNotice.hidden = selected.length < 2;
    downloadButton.disabled = selected.length < 2;
    resultStatus.classList.toggle('sr-only', selected.length >= 2);
    if (selected.length < 2) {
      resultStatus.textContent = selected.length
        ? translate('Select one more product to compare them.')
        : translate('Select two to eight products to compare them.');
      return;
    }
    resultStatus.textContent = translate('Comparing {count} products.', { count: numberText(selected.length) });
    const headerRow = head.insertRow();
    const field = document.createElement('th');
    field.scope = 'col';
    field.textContent = translate('Product details');
    headerRow.append(field);
    for (const product of selected) {
      const cell = document.createElement('th');
      const link = document.createElement('a');
      cell.scope = 'col';
      link.href = localizedPath(site.urls.product(product.id), activeLocale());
      link.textContent = product.name;
      cell.append(link);
      if (product.fictional) {
        const example = document.createElement('small');
        example.textContent = translate('Fictional example');
        cell.append(example);
      }
      headerRow.append(cell);
    }
    for (const [label, value] of fields) {
      const row = body.insertRow();
      const heading = document.createElement('th');
      heading.scope = 'row';
      heading.textContent = translate(label);
      row.append(heading);
      for (const product of selected) row.insertCell().textContent = value(product);
    }
  }

  const params = new URLSearchParams(location.search);
  const available = new Set(products.map(({ id }) => id));
  const initial = new Set([...new Set(params.getAll('product'))].filter((id) => available.has(id)).slice(0, 8));
  for (const checkbox of selection) checkbox.checked = initial.has(checkbox.value);
  form.addEventListener('change', () => render());
  form.addEventListener('submit', (event) => event.preventDefault());
  downloadButton.addEventListener('click', () => downloadJson('kosselx-comparison.json', { productIds: selected.map(({ id }) => id), products: selected }));
  render(false);
  const productChoices = form.querySelector('fieldset');
  if (productChoices) productChoices.disabled = false;
}
