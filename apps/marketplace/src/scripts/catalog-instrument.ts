const instrument = document.querySelector<HTMLElement>('[data-instrument]');
if (instrument) {
  const images = Array.from(instrument.querySelectorAll<HTMLImageElement>('[data-plate-image]'));
  const captions = Array.from(instrument.querySelectorAll<HTMLElement>('[data-plate-caption]'));
  const controls = instrument.querySelector<HTMLElement>('[data-plate-controls]');
  const counter = instrument.querySelector<HTMLElement>('[data-plate-count]');
  let index = 0;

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
      button.addEventListener('click', () => move(button.dataset.step === '-1' ? -1 : 1));
    });
    controls.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      move(event.key === 'ArrowLeft' ? -1 : 1);
    });
    controls.hidden = false;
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
  };
  field.addEventListener('pointermove', (event) => {
    if (!motion.matches || event.pointerType !== 'mouse') return;
    field.style.setProperty('--beam-x', event.offsetX + 'px');
    field.style.setProperty('--beam-y', event.offsetY + 'px');
    field.setAttribute('data-lit', '');
  });
  field.addEventListener('pointerleave', clear);
  motion.addEventListener('change', clear);
}
