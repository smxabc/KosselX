import { searchProducts } from '@kosselx/sdk/search';
import { activeLocale, loadTranslations, localizedPath, numberText, translate } from '../i18n/runtime';
import { capabilityName, categoryName, products } from '../lib/catalog';
import { site } from '../lib/site';

await loadTranslations();
const searchCatalog = activeLocale() === 'en' ? products : products.map((product) => ({
  ...product,
  description: [product.description, translate(product.description), translate(categoryName(product.category))].join(' '),
  capabilities: product.capabilities.map((capability) => ({
    ...capability,
    description: [capability.description, translate(capability.description), translate(capabilityName(capability.id))].join(' '),
  })),
}));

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
    const results = searchProducts(searchCatalog, {
      query: searchField.value.trim().slice(0, 200),
      category: selectedCategory.value || undefined,
      capabilities: selectedCapability.value ? [selectedCapability.value] : undefined,
    });
    const visible = new Set(results.map(({ id }) => id));
    for (const card of cards) card.hidden = !visible.has(card.dataset.product ?? '');
    resultCount.textContent = results.length === 1
      ? translate('{count} product', { count: numberText(results.length) })
      : translate('{count} products', { count: numberText(results.length) });
    emptyMessage.hidden = results.length !== 0;
    if (updateUrl) {
      const params = new URLSearchParams();
      if (searchField.value.trim()) params.set('q', searchField.value.trim());
      if (selectedCategory.value) params.set('category', selectedCategory.value);
      if (selectedCapability.value) params.set('capability', selectedCapability.value);
      const target = new URL(location.href);
      target.search = params.toString();
      history.replaceState(null, '', target);
    }
  }

  function updateCompareLink() {
    const ids = [...selection].filter(({ checked }) => checked).map(({ value }) => value);
    const url = new URL(localizedPath(site.urls.compare, activeLocale()), location.origin);
    for (const id of ids) url.searchParams.append('product', id);
    for (const checkbox of selection) checkbox.disabled = ids.length === 8 && !checkbox.checked;
    compareLink.href = url.href;
    label.textContent = ids.length
      ? translate('Compare selected ({count})', { count: numberText(ids.length) })
      : translate('Compare products');
  }

  const params = new URLSearchParams(location.search);
  // The page is interactive while the browser loads the catalog and its language.
  // Preserve any input already entered before these listeners attach.
  const editedWhileLoading = Boolean(query.value || category.value || capability.value);
  if (!query.value) query.value = (params.get('q') ?? '').slice(0, 200);
  if (!category.value) category.value = params.get('category') ?? '';
  if (!capability.value) capability.value = params.get('capability') ?? '';
  applyFilters(editedWhileLoading);
  updateCompareLink();
  filters.addEventListener('input', () => applyFilters());
  filters.addEventListener('submit', (event) => {
    event.preventDefault();
    applyFilters();
  });
  filters.addEventListener('reset', () => setTimeout(() => applyFilters(), 0));
  for (const checkbox of selection) checkbox.addEventListener('change', updateCompareLink);
}
