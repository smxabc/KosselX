import { searchProducts } from '@kosselx/sdk/search';
import { products } from '../lib/catalog';
import { site } from '../lib/site';

const filters = document.querySelector<HTMLFormElement>('#explore-filters');
const query = document.querySelector<HTMLInputElement>('#query');
const category = document.querySelector<HTMLSelectElement>('#category');
const capability = document.querySelector<HTMLSelectElement>('#capability');
const counter = document.querySelector('#result-count');
const empty = document.querySelector<HTMLElement>('#explore-empty');
const compare = document.querySelector<HTMLAnchorElement>('#compare-selection');
const compareLabel = compare?.querySelector('span');
const cards = document.querySelectorAll<HTMLElement>('[data-product]');
const selection = document.querySelectorAll<HTMLInputElement>('[name=product]');

if (filters && query && category && capability && counter && empty && compare && compareLabel) {
  const selectedCategory = category;
  const selectedCapability = capability;
  const searchField = query;
  const resultCount = counter;
  const emptyMessage = empty;
  const compareLink = compare;
  const label = compareLabel;

  function applyFilters(updateUrl = true) {
    const results = searchProducts(products, {
      query: searchField.value.trim().slice(0, 200),
      category: selectedCategory.value || undefined,
      capabilities: selectedCapability.value ? [selectedCapability.value] : undefined,
    });
    const visible = new Set(results.map(({ id }) => id));
    for (const card of cards) card.hidden = !visible.has(card.dataset.product ?? '');
    resultCount.textContent = `${results.length} ${results.length === 1 ? 'product' : 'products'}`;
    emptyMessage.hidden = results.length !== 0;
    if (updateUrl) {
      const params = new URLSearchParams();
      if (searchField.value.trim()) params.set('q', searchField.value.trim());
      if (selectedCategory.value) params.set('category', selectedCategory.value);
      if (selectedCapability.value) params.set('capability', selectedCapability.value);
      history.replaceState(null, '', params.size ? `?${params}` : location.pathname);
    }
  }

  function updateCompareLink() {
    const ids = [...selection].filter(({ checked }) => checked).map(({ value }) => value);
    const url = new URL(site.urls.compare, location.origin);
    for (const id of ids) url.searchParams.append('product', id);
    for (const checkbox of selection) checkbox.disabled = ids.length === 8 && !checkbox.checked;
    compareLink.href = url.href;
    label.textContent = ids.length ? `Compare selected (${ids.length})` : 'Compare products';
  }

  const params = new URLSearchParams(location.search);
  query.value = (params.get('q') ?? '').slice(0, 200);
  category.value = params.get('category') ?? '';
  capability.value = params.get('capability') ?? '';
  applyFilters(false);
  updateCompareLink();
  filters.addEventListener('input', () => applyFilters());
  filters.addEventListener('submit', (event) => {
    event.preventDefault();
    applyFilters();
  });
  filters.addEventListener('reset', () => setTimeout(() => applyFilters(), 0));
  for (const checkbox of selection) checkbox.addEventListener('change', updateCompareLink);
}
