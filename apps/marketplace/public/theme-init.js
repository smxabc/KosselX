(() => {
  const key = 'kosselx-theme';
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  const root = document.documentElement;
  const valid = (value) => value === 'light' || value === 'dark' || value === 'system';
  let preference = 'system';

  try {
    const saved = localStorage.getItem(key);
    if (valid(saved)) preference = saved;
  } catch {
    // The system choice also works when storage is unavailable.
  }

  const appearance = document.querySelectorAll('meta[name="theme-color"]');
  function apply() {
    const theme = preference === 'system' ? (system.matches ? 'dark' : 'light') : preference;
    root.dataset.theme = theme;
    root.dataset.themePreference = preference;
    for (const meta of appearance) {
      meta.setAttribute('content', theme === 'dark' ? '#101219' : '#f7f6f2');
    }
  }

  apply();
  system.addEventListener('change', apply);
  document.addEventListener('DOMContentLoaded', () => {
    const picker = document.getElementById('theme-picker');
    if (!(picker instanceof HTMLDetailsElement)) return;
    const choices = picker.querySelectorAll('button[data-theme-choice]');
    const trigger = picker.querySelector('summary');
    function updateChoices() {
      for (const choice of choices) {
        choice.setAttribute('aria-pressed', String(choice.dataset.themeChoice === preference));
      }
    }
    updateChoices();
    picker.hidden = false;

    for (const choice of choices) {
      choice.addEventListener('click', () => {
        const value = choice.dataset.themeChoice;
        if (!valid(value)) return;
        preference = value;
        try {
          localStorage.setItem(key, preference);
        } catch {
          // The choice is still applied to the current page.
        }
        apply();
        updateChoices();
        picker.open = false;
        trigger?.focus({ preventScroll: true });
      });
    }

    window.addEventListener('storage', (event) => {
      if (event.key !== key && event.key !== null) return;
      preference = valid(event.newValue) ? event.newValue : 'system';
      apply();
      updateChoices();
    });
  });
})();
