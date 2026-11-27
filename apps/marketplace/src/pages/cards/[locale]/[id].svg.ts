import type { APIRoute, GetStaticPaths } from 'astro';
import { type Dictionary, translated } from '../../../i18n/messages';
import { htmlLanguage, locales, type Locale } from '../../../i18n/routing';
import { products } from '../../../lib/catalog';
import { escapeMarkup } from '../../../lib/markup';

const dictionaries = import.meta.glob<Dictionary>('../../../i18n/translations/*.json', { eager: true, import: 'default' });

export const getStaticPaths: GetStaticPaths = () =>
  locales.flatMap((locale) => products.map((product) => ({
    params: { locale, id: product.id },
    props: { locale, name: product.name, fictional: product.fictional },
  })));

export const GET: APIRoute = ({ props }) => {
  const { locale, name, fictional } = props as { locale: Locale; name: string; fictional: boolean };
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
  return new Response(`<svg xmlns="http://www.w3.org/2000/svg" width="440" height="152" viewBox="0 0 440 152" role="img" aria-labelledby="title" xml:lang="${htmlLanguage(locale)}">
  <title id="title">${title}</title>
  <rect x="1" y="1" width="438" height="150" rx="15" fill="#121c22" stroke="#495958" stroke-width="2"/>
  <path d="M24 44h22l12-12 12 12h40" fill="none" stroke="#71e4be" stroke-width="3"/>
  <text x="124" y="49" fill="#eef5f1" font-size="17" font-weight="700" font-family="system-ui,sans-serif">KosselX</text>
  <text x="24" y="86" fill="#eef5f1" font-size="18" font-weight="700" font-family="system-ui,sans-serif">${escapeMarkup(visibleName)}</text>
  <text x="24" y="120" fill="#99efcf" font-size="15" font-family="system-ui,sans-serif">${escapeMarkup(listingType)}</text>
</svg>\n`, { headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' } });
};
