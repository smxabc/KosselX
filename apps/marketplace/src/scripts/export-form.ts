import type { Product } from '@kosselx/protocol';
import { loadTranslations, translate } from '../i18n/runtime';
import { downloadJson } from './download';

await loadTranslations();

for (const form of document.querySelectorAll<HTMLFormElement>('.export-form')) {
  const type = form.dataset.type;
  const fields = form.querySelector<HTMLFieldSetElement>('[data-local-fields]');
  const status = form.querySelector<HTMLElement>('.form-status');
  const reportProduct = form.querySelector<HTMLSelectElement>('[name=product]');
  if (reportProduct) reportProduct.value = new URLSearchParams(location.search).get('product') ?? '';

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!status || !form.dataset.filename) return;
    const data = new FormData(form);
    const value = (key: string) => String(data.get(key) ?? '').trim();
    const requiredFields = [...form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>('input[required], textarea[required]')];
    const blankField = requiredFields.find((field) => field.value.trim() === '');
    if (blankField) {
      status.textContent = translate('Complete the empty required field.');
      blankField.focus();
      return;
    }
    const createdAt = new Date().toISOString();
    let draft: unknown;
    if (type === 'submission') {
      const starter: Product = JSON.parse(value('template'));
      const publisher = { id: value('publisher-id'), name: value('publisher-name') };
      draft = {
        ...starter,
        id: value('id'),
        name: value('name'),
        description: value('description'),
        version: value('version'),
        category: value('category'),
        fictional: data.has('fictional'),
        publisher,
        updatedAt: createdAt,
        ownership: { declaredBy: publisher.name, statement: value('ownership'), status: 'self-declared' },
      } satisfies Product;
    } else if (type === 'report') {
      draft = {
        type: 'listing-report',
        productId: value('product'),
        reason: value('reason'),
        description: value('description'),
        createdAt,
      };
    } else return;

    downloadJson(form.dataset.filename, draft);
    status.textContent = form.dataset.notice ?? translate('Download prepared.');
  });
  if (fields) {
    fields.disabled = false;
    form.querySelector<HTMLElement>('[data-local-notice]')?.setAttribute('hidden', '');
  }
}
