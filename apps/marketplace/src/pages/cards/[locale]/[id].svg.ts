import type { APIRoute, GetStaticPaths } from 'astro';
import { type Dictionary, translated } from '../../../i18n/messages';
import { htmlLanguage, locales, type Locale } from '../../../i18n/routing';
import { products } from '../../../lib/catalog';
import { escapeMarkup } from '../../../lib/markup';
import { plateAsset } from '../../../lib/plate-art';

const dictionaries = import.meta.glob<Dictionary>('../../../i18n/translations/*.json', { eager: true, import: 'default' });

// Only first-party illustrations from the checked-in fixed set can enter an embed.
const plates = import.meta.glob<string>('../../../../public/plates/*-card.svg', { eager: true, query: '?raw', import: 'default' });

export const getStaticPaths: GetStaticPaths = () =>
  locales.flatMap((locale) => products.map((product) => ({
    params: { locale, id: product.id },
    props: { locale, id: product.id, name: product.name, fictional: product.fictional },
  })));

export const GET: APIRoute = ({ props }) => {
  const { locale, id, name, fictional } = props as { locale: Locale; id: string; name: string; fictional: boolean };
  const dictionary = dictionaries[`../../../i18n/translations/${locale}.json`] ?? {};
  const listingType = translated(dictionary, fictional ? 'Fictional example' : 'Product listing');
  const characters = Array.from(name.trim()).filter((character) => {
    const point = character.codePointAt(0) ?? 0;
    return (point >= 32 && point <= 0xd7ff) || (point >= 0xe000 && point <= 0xfffd) || point >= 0x10000;
  });
  const title = escapeMarkup(translated(dictionary, '{product} on KosselX · {listingType}', {
    product: characters.join(''),
    listingType,
  }));
  const visibleName = characters.length > 23 ? characters.slice(0, 22).join('') + '…' : characters.join('');
  const art = plates['../../../../public' + plateAsset(id, 'card')];
  if (!art) throw new Error('Missing first-party exchange illustration.');
  const inset = art.replace('<svg ', '<svg x="278" y="8" width="144" height="77" ');
  return new Response(`<svg xmlns="http://www.w3.org/2000/svg" width="440" height="152" viewBox="0 0 440 152" role="img" aria-labelledby="title" xml:lang="${htmlLanguage(locale)}">
  <title id="title">${title}</title>
  <rect x="1" y="1" width="438" height="150" rx="3" fill="#101427" stroke="#697598" stroke-width="2"/>
  <path d="M23 20v18m0-9 9-9m-9 9 9 9m3-18 10 18m0-18-10 18" fill="none" stroke="#f2f3ff" stroke-width="2"/>
  <text x="56" y="37" fill="#f2f3ff" font-size="20" font-weight="700" font-family="system-ui,sans-serif">KosselX</text>
  <text x="23" y="69" fill="#c3cfff" font-size="14" font-family="system-ui,sans-serif">${escapeMarkup(listingType)}</text>
  ${inset}
  <path d="M18 92h404" stroke="#64708f"/>
  <defs><clipPath id="label"><rect x="20" y="96" width="365" height="47"/></clipPath></defs>
  <text x="23" y="129" clip-path="url(#label)" fill="#f7f6f2" font-size="23" font-weight="600" font-family="system-ui,sans-serif">${escapeMarkup(visibleName)}</text>
  <path d="m399 129 13-13m-12 0h12v12" stroke="#acbdff" stroke-width="2" fill="none"/>
</svg>\n`, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' } });
};
