import { loadTranslations, translate } from '../i18n/runtime';
import { escapeMarkup } from '../lib/markup';

await loadTranslations();

const card = document.querySelector<HTMLElement>('[data-share-card]');
const field = card?.querySelector<HTMLElement>('[data-embed-field]');
const source = card?.querySelector<HTMLTextAreaElement>('#embed-html');
const copy = card?.querySelector<HTMLButtonElement>('[data-copy-embed]');
const status = card?.querySelector<HTMLElement>('[data-embed-status]');
const asset = card?.querySelector<HTMLAnchorElement>('a[data-localized-card]');
const listing = card?.querySelector<HTMLAnchorElement>('.share-preview');
const canonical = document.querySelector<HTMLLinkElement>('link[rel=canonical]');

if (card && field && source && copy && status && asset && listing) {
  const alt = translate('{product} on KosselX · {listingType}', {
    product: card.dataset.productName ?? '',
    listingType: card.dataset.fictional === 'true' ? translate('Fictional example') : translate('Product listing'),
  });
  source.value = `<a href="${escapeMarkup(canonical?.href ?? listing.href)}" rel="noreferrer">
  <img src="./${escapeMarkup(asset.download)}" width="440" height="152" alt="${escapeMarkup(alt)}">
</a>`;
  field.hidden = false;
  copy.hidden = false;
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(source.value);
      status.textContent = translate('Embed HTML copied.');
    } catch {
      source.focus();
      source.select();
      status.textContent = translate('Copy the selected HTML.');
    }
  });
}
