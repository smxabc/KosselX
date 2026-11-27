import { compareProducts } from '@kosselx/sdk/search';
import type { Product } from '@kosselx/protocol';
import { capabilityName, categoryName, products } from '../lib/catalog';
import { formatPrice } from '../lib/format';
import { site } from '../lib/site';
import { downloadJson } from './download';

const form = document.querySelector<HTMLFormElement>('#compare-form');
const table = document.querySelector<HTMLTableElement>('#comparison-table');
const selection = document.querySelectorAll<HTMLInputElement>('#compare-form input[name=product]');
const status = document.querySelector<HTMLElement>('#comparison-status');
const download = document.querySelector<HTMLButtonElement>('#download-comparison');

const renderList = (items: string[]) => items.join(', ') || 'Unspecified';
const fields: [string, (product: Product) => string][] = [
  ['Category', ({ category }) => categoryName(category)],
  ['Publisher', ({ publisher }) => publisher.name],
  ['Version', ({ version }) => version],
  ['Price', ({ pricing }) => formatPrice(pricing)],
  ['License', ({ licensing }) => licensing.id],
  ['Deployment', ({ deployment }) => renderList(deployment.modes)],
  ['Hosting', ({ deployment }) => renderList(deployment.hosting)],
  ['Technologies', ({ technologies }) => renderList(technologies)],
  ['Support', ({ support }) => renderList(support.channels)],
  ['Capabilities', ({ capabilities }) => renderList(capabilities.map(({ id, status }) => `${capabilityName(id)} (${status})`))],
  ['Evidence', ({ evidence }) => renderList(evidence.map(({ kind, summary }) => `${kind}: ${summary}`))],
];

if (form && table?.tHead && table.tBodies[0] && table.parentElement && status && download) {
  const head = table.tHead;
  const body = table.tBodies[0];
  const region = table.parentElement;
  const resultStatus = status;
  const downloadButton = download;
  let selected: Product[] = [];

  function render(updateUrl = true) {
    const ids = [...selection].filter(({ checked }) => checked).map(({ value }) => value);
    selected = compareProducts(products, ids);
    for (const checkbox of selection) checkbox.disabled = ids.length === 8 && !checkbox.checked;
    if (updateUrl) {
      const params = new URLSearchParams();
      for (const id of ids) params.append('product', id);
      history.replaceState(null, '', params.size ? `?${params}` : location.pathname);
    }
    head.replaceChildren();
    body.replaceChildren();
    region.hidden = selected.length < 2;
    downloadButton.disabled = selected.length < 2;
    resultStatus.classList.toggle('sr-only', selected.length >= 2);
    if (selected.length < 2) {
      resultStatus.textContent = selected.length ? 'Select one more product to compare them.' : 'Select two to eight products to compare them.';
      return;
    }
    resultStatus.textContent = `Comparing ${selected.length} products.`;
    const headerRow = head.insertRow();
    const field = document.createElement('th');
    field.scope = 'col';
    field.textContent = 'Product details';
    headerRow.append(field);
    for (const product of selected) {
      const cell = document.createElement('th');
      const link = document.createElement('a');
      cell.scope = 'col';
      link.href = site.urls.product(product.id);
      link.textContent = product.name;
      cell.append(link);
      if (product.fictional) {
        const example = document.createElement('small');
        example.textContent = 'Fictional example';
        cell.append(example);
      }
      headerRow.append(cell);
    }
    for (const [label, value] of fields) {
      const row = body.insertRow();
      const heading = document.createElement('th');
      heading.scope = 'row';
      heading.textContent = label;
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
}
