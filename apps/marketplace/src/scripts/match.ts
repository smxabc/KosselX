import { matchRequirements, requirementsSchema } from '@kosselx/matching-engine';
import { capabilities, capabilityName, products } from '../lib/catalog';
import { site } from '../lib/site';
import { downloadJson } from './download';

type Requirements = Parameters<typeof matchRequirements>[1];
type Match = ReturnType<typeof matchRequirements>[number];

const form = document.querySelector<HTMLFormElement>('[data-requirements-form]');
const fields = form?.querySelector<HTMLFieldSetElement>('[data-local-fields]');
const requestStatus = form?.querySelector<HTMLElement>('[data-request-status]');
const results = document.querySelector<HTMLElement>('#match-results');
const status = document.querySelector<HTMLElement>('#match-status');
const download = document.querySelector<HTMLButtonElement>('#download-matches');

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
    technologies: collect('technology'),
    support: collect('support'),
    budget: maximum === '' ? undefined : {
      max: Number(maximum),
      currency: value('currency'),
      model: value('budget-model') as 'monthly' | 'annual' | 'one-time',
    },
  };
}

function renderMatch(match: Match) {
  const item = document.createElement('article');
  item.className = 'surface result-card';
  const topline = document.createElement('div');
  topline.className = 'match-card-topline';
  const heading = document.createElement('h3');
  const product = document.createElement('a');
  product.href = site.urls.product(match.product.id);
  product.textContent = match.product.name;
  heading.append(product);
  const badge = document.createElement('span');
  badge.className = match.eligible ? 'status-label positive' : 'status-label gap';
  badge.textContent = match.eligible ? 'Meets requirements' : 'Missing requirements';
  topline.append(heading, badge);
  item.append(topline);

  const meta = document.createElement('p');
  meta.className = 'match-meta';
  meta.textContent = [match.product.fictional ? 'Fictional example' : '', match.price].filter(Boolean).join(' · ');
  item.append(meta);

  const appendList = (label: string, values: string[], productLinks = false) => {
    if (values.length === 0) return;
    const title = document.createElement('h4');
    title.textContent = label;
    item.append(title);
    const list = document.createElement('ul');
    for (const value of values) {
      const entry = document.createElement('li');
      const alternative = productLinks && products.find((product) => product.id === value);
      if (alternative) {
        const link = document.createElement('a');
        link.href = site.urls.product(alternative.id);
        link.textContent = alternative.name;
        entry.append(link);
      } else entry.textContent = value;
      list.append(entry);
    }
    item.append(list);
  };
  appendList('Matched capabilities', match.matched.map(capabilityName));
  appendList('Reasons', match.reasons);
  appendList('Missing capabilities', match.missing.map(capabilityName));
  appendList('Gaps', match.gaps);
  appendList('Evidence', match.evidence);
  appendList('Alternatives', match.alternatives, true);
  return item;
}

if (form && results && status && download && fields) {
  let report: { requirements: Requirements; matches: Match[] } | undefined;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const result = requirementsSchema.safeParse(readRequirements(new FormData(form)));
    if (!result.success) {
      const firstIssue = result.error.issues[0];
      status.textContent = `Review the requirements. ${firstIssue?.path.join(' ') ?? 'Field'}: ${firstIssue?.message ?? 'Invalid input.'}`;
      status.focus();
      return;
    }
    const requirements = result.data;
    if (event.submitter instanceof HTMLButtonElement && event.submitter.value === 'download') {
      downloadJson('kosselx-buyer-request.json', requirements);
      if (requestStatus) requestStatus.textContent = 'Buyer request downloaded.';
      return;
    }
    const matches = matchRequirements(products, requirements);
    report = { requirements, matches };
    const eligible = matches.filter((match) => match.eligible).length;
    results.replaceChildren(...matches.map(renderMatch));
    status.textContent = matches.length === 0
      ? 'The catalog contains no products to evaluate.'
      : `${eligible} of ${matches.length} products meet the requirements.`;
    download.disabled = false;
    if (window.matchMedia('(max-width: 610px)').matches) status.focus();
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
    status.textContent = 'Requirements changed. Choose Find matches to update the results.';
    download.disabled = true;
  });
  download.addEventListener('click', () => {
    if (report) downloadJson('kosselx-matches.json', report);
  });
  fields.disabled = false;
  form.querySelector<HTMLElement>('[data-local-notice]')?.setAttribute('hidden', '');
}
