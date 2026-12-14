/** Add single-step buttons while keeping the slider's input handler authoritative. */
export function sliderControls(input: HTMLInputElement, label: string) {
  const element = document.createElement('div'); element.className = 'slider-controls';
  function button(direction: -1 | 1) {
    const control = document.createElement('button'); control.type = 'button';
    control.textContent = direction === -1 ? '−' : '+';
    control.setAttribute('aria-label', `${direction === -1 ? 'Decrease' : 'Increase'} ${label}`);
    control.setAttribute('aria-controls', input.id);
    control.addEventListener('click', () => {
      if (input.matches(':disabled')) return;
      const previous = input.value;
      if (direction === -1) input.stepDown(); else input.stepUp();
      if (input.value !== previous) input.dispatchEvent(new Event('input', { bubbles: true }));
      sync();
    });
    return control;
  }
  const decrease = button(-1), increase = button(1);
  element.append(decrease, input, increase);
  function sync() {
    decrease.disabled = input.disabled || input.valueAsNumber <= Number(input.min);
    increase.disabled = input.disabled || input.valueAsNumber >= Number(input.max);
  }
  input.addEventListener('input', sync);
  sync();
  return { element, sync };
}
