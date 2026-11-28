const instrument = document.querySelector<HTMLElement>('[data-instrument]');
if (instrument) {
  const images = Array.from(instrument.querySelectorAll<HTMLElement>('[data-plate-image]'));
  const captions = Array.from(instrument.querySelectorAll<HTMLElement>('[data-plate-caption]'));
  const controls = instrument.querySelector<HTMLElement>('[data-plate-controls]');
  const playback = instrument.querySelector<HTMLButtonElement>('[data-plate-play]');
  const announcements = instrument.querySelector<HTMLElement>('[data-plate-captions]');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const counter = instrument.querySelector<HTMLElement>('[data-plate-count]');
  let index = 0;
  let interval: number | undefined;

  function stopPlayback() {
    if (interval === undefined) return;
    window.clearInterval(interval);
    interval = undefined;
    playback?.setAttribute('aria-pressed', 'false');
    announcements?.setAttribute('aria-live', 'polite');
  }

  function move(step: number) {
    images[index].hidden = true;
    captions[index].hidden = true;
    index = (index + step + images.length) % images.length;
    images[index].hidden = false;
    captions[index].hidden = false;
    if (counter) counter.textContent = String(index + 1).padStart(2, '0');
  }

  if (controls && images.length > 1 && images.length === captions.length) {
    controls.querySelectorAll<HTMLButtonElement>('button[data-step]').forEach((button) => {
      button.addEventListener('click', () => {
        stopPlayback();
        move(button.dataset.step === '-1' ? -1 : 1);
      });
    });
    controls.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      stopPlayback();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    });
    controls.hidden = false;
  }

  if (playback && announcements) {
    playback.hidden = reducedMotion.matches;
    reducedMotion.addEventListener('change', () => {
      stopPlayback();
      playback.hidden = reducedMotion.matches;
    });
    playback.addEventListener('click', () => {
      if (interval !== undefined) {
        stopPlayback();
        return;
      }
      if (reducedMotion.matches) return;
      announcements.setAttribute('aria-live', 'off');
      playback.setAttribute('aria-pressed', 'true');
      interval = window.setInterval(() => move(1), 5200);
    });
    announcements.addEventListener('pointerenter', stopPlayback);
    announcements.addEventListener('focusin', stopPlayback);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) stopPlayback();
    });
    window.addEventListener('pagehide', stopPlayback);
  }
}

// The print catches a small pool of light under a precise pointer.
// Position remains transient; touch and reduced-motion modes use the static print.
const field = instrument?.querySelector<HTMLElement>('.plot-field');
if (field) {
  const motion = matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
  const clear = () => {
    field.removeAttribute('data-lit');
    field.style.removeProperty('--beam-x');
    field.style.removeProperty('--beam-y');
    field.style.removeProperty('--optic-x');
    field.style.removeProperty('--optic-y');
  };
  field.addEventListener('pointermove', (event) => {
    if (!motion.matches || event.pointerType !== 'mouse') return;
    field.style.setProperty('--beam-x', event.offsetX + 'px');
    field.style.setProperty('--beam-y', event.offsetY + 'px');
    const bounds = field.getBoundingClientRect();
    const horizontal = (event.clientX - bounds.left) / bounds.width - 0.5;
    const vertical = (event.clientY - bounds.top) / bounds.height - 0.5;
    field.style.setProperty('--optic-x', (horizontal * 11).toFixed(2) + 'px');
    field.style.setProperty('--optic-y', (vertical * 8).toFixed(2) + 'px');
    field.setAttribute('data-lit', '');
  });
  field.addEventListener('pointerleave', clear);
  motion.addEventListener('change', clear);
}
