import { matchRequirements, requirementsSchema } from '@kosselx/matching-engine';
import minutesheetBrief from '../../../../examples/buyer-requests/minutesheet.json';
import { displayMatcherMessage, displayPrice } from '../i18n/display';
import { activeLocale, loadTranslations, localizedPath, numberText, translate } from '../i18n/runtime';
import { capabilities, capabilityName, isLiveCatalog, products } from '../lib/catalog';
import { getProductCommerce } from '@kosselx/protocol/commerce';
import { rightsTypes } from '../lib/commerce';
import { site } from '../lib/site';
import { downloadJson } from './download';

await loadTranslations();

type Requirements = Parameters<typeof matchRequirements>[1];
type Receipts = Parameters<typeof matchRequirements>[2];
type Match = ReturnType<typeof matchRequirements>[number];

const form = document.querySelector<HTMLFormElement>('[data-requirements-form]');
const fields = form?.querySelector<HTMLFieldSetElement>('[data-local-fields]');
const requestStatus = form?.querySelector<HTMLElement>('[data-request-status]');
const results = document.querySelector<HTMLElement>('#match-results');
const status = document.querySelector<HTMLElement>('#match-status');
const download = document.querySelector<HTMLButtonElement>('#download-matches');
const gapPanel = document.querySelector<HTMLElement>('#mandatory-gaps');
const gapSummary = document.querySelector<HTMLParagraphElement>('#mandatory-gaps-summary');
const gapList = document.querySelector<HTMLUListElement>('#mandatory-gaps-list');
const gapDownload = document.querySelector<HTMLButtonElement>('#download-gap-request');
const gapDownloadStatus = document.querySelector<HTMLParagraphElement>('#gap-request-status');

function readRequirements(data: FormData): Requirements {
  const value = (name: string) => String(data.get(name) ?? '').trim();
  const collect = (name: string) => data.getAll(name).map(String);
  const capabilityIds = (priority: string) => capabilities.filter(({ id }) => value(`capability:${id}`) === priority).map(({ id }) => id);
  const maximum = value('budget-max');
  return {
    description: value('description') || undefined,
    required: capabilityIds('required'),
    optional: capabilityIds('optional'),
    deployment: value('deployment') || undefined,
    hosting: value('hosting') || undefined,
    license: value('license') || undefined,
    rightsType: (value('rights-type') || undefined) as Requirements['rightsType'],
    technologies: collect('technology'),
    support: collect('support'),
    budget: maximum === '' ? undefined : {
      max: Number(maximum),
      currency: value('currency'),
      model: value('budget-model') as NonNullable<Requirements['budget']>['model'],
    },
  };
}

function loadDemo(form: HTMLFormElement, scenario: string) {
  const requirements = requirementsSchema.parse(minutesheetBrief);
  for (const id of requirements.required ?? []) {
    const field = form.elements.namedItem(`capability:${id}`);
    if (field instanceof HTMLSelectElement) field.value = 'required';
  }
  if (scenario === 'minutesheet-invoicing') {
    const invoicing = form.elements.namedItem('capability:invoice-generation');
    if (invoicing instanceof HTMLSelectElement) invoicing.value = 'required';
  }
  const values = {
    description: translate('Synthetic studio brief: I need to export project time totals while working offline. I can run Node.js locally and need a free software license.'),
    deployment: requirements.deployment,
    'rights-type': requirements.rightsType,
    'budget-max': requirements.budget?.max,
    currency: requirements.budget?.currency,
    'budget-model': requirements.budget?.model,
  };
  for (const [name, value] of Object.entries(values)) {
    const field = form.elements.namedItem(name);
    if ((field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement || field instanceof HTMLSelectElement) && value !== undefined) {
      field.value = String(value);
    }
  }
  for (const field of form.querySelectorAll<HTMLInputElement>('input[name="technology"]')) {
    field.checked = requirements.technologies?.includes(field.value) ?? false;
  }
  form.querySelector('[data-demo-loaded]')?.removeAttribute('hidden');
  form.requestSubmit();
}

function renderMatch(match: Match) {
  const item = document.createElement('article');
  item.className = 'surface result-card';
  const topline = document.createElement('div');
  topline.className = 'match-card-topline';
  const heading = document.createElement('h3');
  const product = document.createElement('a');
  product.href = localizedPath(site.urls.product(match.product.id), activeLocale());
  product.textContent = match.product.name;
  heading.append(product);
  const badge = document.createElement('span');
  badge.className = match.eligible ? 'status-label positive' : 'status-label gap';
  badge.textContent = match.eligible ? translate('Meets requirements') : translate('Missing requirements');
  const glyph = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  glyph.setAttribute('viewBox', '0 0 24 24');
  glyph.setAttribute('aria-hidden', 'true');
  glyph.setAttribute('class', 'result-glyph');
  const mark = document.createElementNS(glyph.namespaceURI, 'path');
  mark.setAttribute('d', match.eligible ? 'M4 12l5 5L20 6' : 'M4 12h6m4 0h6m-8-7v4m0 6v4');
  glyph.append(mark);
  topline.append(glyph, heading, badge);
  item.append(topline);

  const meta = document.createElement('p');
  meta.className = 'match-meta';
  meta.textContent = [
    match.product.fictional ? translate('Fictional example') : '',
    displayPrice(match.product.pricing),
    translate(rightsTypes[getProductCommerce(match.product).rights.type]),
  ].filter(Boolean).join(' · ');
  item.append(meta);

  const explanation = document.createElement('details');
  explanation.className = 'result-explanation';
  const summary = document.createElement('summary');
  summary.textContent = translate('Match details');
  explanation.append(summary);

  const appendList = (label: string, values: string[], parent: HTMLElement, productLinks = false) => {
    if (values.length === 0) return;
    const title = document.createElement('h4');
    title.textContent = label;
    parent.append(title);
    const list = document.createElement('ul');
    for (const value of values) {
      const entry = document.createElement('li');
      const alternative = productLinks && products.find((product) => product.id === value);
      if (alternative) {
        const link = document.createElement('a');
        link.href = localizedPath(site.urls.product(alternative.id), activeLocale());
        link.textContent = alternative.name;
        entry.append(link);
      } else entry.textContent = value;
      list.append(entry);
    }
    parent.append(list);
  };
  const capabilityNames = (ids: string[]) => ids.map((id) => translate(capabilityName(id)));
  appendList(translate('Matched capabilities'), capabilityNames(match.matched), explanation);
  appendList(translate('Reasons'), match.reasons.map(displayMatcherMessage), explanation);
  appendList(translate('Missing capabilities'), capabilityNames(match.missing), item);
  appendList(translate('Gaps'), match.gaps.map(displayMatcherMessage), item);
  appendList(translate('Evidence'), match.evidence.map(displayMatcherMessage), item);
  appendList(translate('Alternatives'), match.alternatives, explanation, true);
  if (explanation.childElementCount > 1) item.append(explanation);
  return item;
}

if (form && results && status && download && fields && gapPanel && gapSummary && gapList && gapDownload && gapDownloadStatus) {
  const receipts = JSON.parse(form.dataset.reviewedReceipts ?? '[]') as Receipts;
  let report: { requirements: Requirements; matches: Match[] } | undefined;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = requirementsSchema.safeParse(readRequirements(new FormData(form)));
    if (!result.success) {
      status.textContent = translate('Review the requirements and enter valid values.');
      status.focus();
      return;
    }
    const requirements = result.data;
    if (event.submitter instanceof HTMLButtonElement && event.submitter.value === 'download') {
      downloadJson('kosselx-buyer-request.json', requirements);
      if (requestStatus) requestStatus.textContent = translate('Buyer request downloaded.');
      return;
    }
    const matches = matchRequirements(products, requirements, receipts);
    report = { requirements, matches };
    const eligible = matches.filter((match) => match.eligible).length;
    const closest = matches[0];
    gapPanel.hidden = matches.length === 0 || eligible > 0;
    gapSummary.textContent = closest
      ? translate('Closest listed product with gaps: {product}', { product: closest.product.name })
      : translate('Review your requirements and download them as a brief.');
    gapList.replaceChildren(...(closest?.mandatoryGaps ?? []).map((gap) => {
      const item = document.createElement('li');
      item.textContent = displayMatcherMessage(gap);
      return item;
    }));
    gapList.hidden = !closest;
    results.replaceChildren(...matches.map(renderMatch));
    status.textContent = matches.length === 0
      ? translate('No approved listings yet')
      : eligible === 0
        ? translate('No product meets all mandatory requirements.')
        : translate('{eligible} of {count} products meet the requirements.', { eligible: numberText(eligible), count: numberText(matches.length) });
    download.disabled = false;
    if (window.matchMedia('(max-width: 610px)').matches) {
      status.focus({ preventScroll: true });
      status.closest('section')?.scrollIntoView({ block: 'start' });
    }
  });
  form.addEventListener('invalid', (event) => {
    if (event.target instanceof HTMLElement) {
      const group = event.target.closest('details');
      if (group) group.open = true;
    }
  }, { capture: true });
  form.addEventListener('input', () => {
    if (requestStatus) requestStatus.textContent = '';
    if (!report) return;
    report = undefined;
    results.replaceChildren();
    gapPanel.hidden = true;
    gapDownloadStatus.textContent = '';
    status.textContent = translate('Requirements changed. Choose Find matches to update the results.');
    download.disabled = true;
  });
  download.addEventListener('click', () => {
    if (report) downloadJson('kosselx-matches.json', report);
  });
  gapDownload.addEventListener('click', () => {
    if (!report) return;
    downloadJson('kosselx-buyer-request.json', report.requirements);
    gapDownloadStatus.textContent = translate('Buyer request downloaded.');
  });
  fields.disabled = false;
  form.querySelector<HTMLElement>('[data-local-notice]')?.setAttribute('hidden', '');
  const scenario = new URLSearchParams(location.search).get('demo');
  if (!isLiveCatalog && form.id === 'match-form' && (scenario === 'minutesheet' || scenario === 'minutesheet-invoicing')) {
    loadDemo(form, scenario);
  }
}
