import { locales, localizedPath } from '../i18n/routing';

const header = document.querySelector<HTMLElement>('[data-site-header]');

if (header) {
  const disclosures = Array.from(header.querySelectorAll<HTMLDetailsElement>('[data-header-disclosure]'));
  const update = () => header.toggleAttribute('data-scrolled', window.scrollY > 16);
  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('pageshow', update);

  document.addEventListener('click', (event) => {
    if (!(event.target instanceof Node)) return;
    for (const disclosure of disclosures) {
      if (disclosure.open && !disclosure.contains(event.target)) disclosure.open = false;
    }
  });

  for (const disclosure of disclosures) {
    const summary = disclosure.querySelector('summary');
    disclosure.addEventListener('toggle', () => {
      for (const other of disclosures) {
        if (other === disclosure || !other.open) continue;
        const inside = disclosure.contains(other);
        if (disclosure.open ? !inside && !other.contains(disclosure) : inside) other.open = false;
      }
    });
    disclosure.addEventListener('keydown', (event) => {
      if (event.key !== 'Escape' || !disclosure.open) return;
      event.preventDefault();
      event.stopPropagation();
      disclosure.open = false;
      summary?.focus({ preventScroll: true });
    });
    disclosure.addEventListener('focusout', (event) => {
      if (event.relatedTarget instanceof Node && !disclosure.parentElement?.contains(event.relatedTarget)) {
        disclosure.open = false;
      }
    });
  }

  const mobileMenu = header.querySelector<HTMLDetailsElement>('[data-mobile-menu]');
  const mobileUtilities = header.querySelector<HTMLElement>('[data-mobile-utilities]');
  const desktopUtilities = header.querySelector<HTMLElement>('[data-header-utilities]');
  const desktop = matchMedia('(min-width: 1201px)');

  if (mobileMenu && mobileUtilities && desktopUtilities) {
    const utilities = Array.from(desktopUtilities.children);
    const positionUtilities = () => {
      mobileMenu.open = false;
      for (const disclosure of disclosures) disclosure.open = false;
      (desktop.matches ? desktopUtilities : mobileUtilities).append(...utilities);
    };
    positionUtilities();
    desktop.addEventListener('change', positionUtilities);
  }
  window.addEventListener('pagehide', () => {
    for (const disclosure of disclosures) disclosure.open = false;
  });

  const languagePicker = header.querySelector<HTMLDetailsElement>('#language-picker');
  if (languagePicker) {
    const languageLinks = languagePicker.querySelectorAll<HTMLAnchorElement>('[data-locale-link]');
    const updateLinks = () => {
      const current = location.pathname + location.search + location.hash;
      for (const link of languageLinks) {
        const locale = locales.find((item) => item === link.dataset.localeLink);
        if (locale) link.href = localizedPath(current, locale);
      }
    };
    languagePicker.addEventListener('toggle', () => {
      if (languagePicker.open) updateLinks();
    });
    languagePicker.addEventListener('click', updateLinks);
    window.addEventListener('hashchange', updateLinks);
  }
}
