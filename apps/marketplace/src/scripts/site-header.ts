const header = document.querySelector<HTMLElement>('[data-site-header]');
const menu = header?.querySelector<HTMLDetailsElement>('[data-mobile-menu]');
const summary = menu?.querySelector<HTMLElement>('summary');

if (header) {
  const update = () => header.toggleAttribute('data-scrolled', window.scrollY > 16);
  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('pageshow', update);
}

if (menu && summary) {
  const closeMenu = () => { menu.open = false; };

  document.addEventListener('pointerdown', (event) => {
    if (menu.open && event.target instanceof Node && !menu.contains(event.target)) closeMenu();
  });
  menu.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape' || !menu.open) return;
    event.preventDefault();
    closeMenu();
    summary.focus();
  });
  menu.addEventListener('focusout', (event) => {
    if (event.relatedTarget instanceof Node && !menu.contains(event.relatedTarget)) closeMenu();
  });
  matchMedia('(min-width: 1201px)').addEventListener('change', closeMenu);
  window.addEventListener('pagehide', closeMenu);
}
