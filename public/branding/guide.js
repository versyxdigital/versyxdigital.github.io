/* Optional enhancements. Guides, downloads and contents links work without JS. */
(() => {
  const status = document.querySelector('[data-copy-status]');
  let timer;
  const announce = (message) => {
    if (!status) return;
    status.textContent = message;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => { status.textContent = ''; }, 3500);
  };
  for (const button of document.querySelectorAll('[data-copy]')) {
    button.addEventListener('click', async () => {
      const value = button.dataset.copy;
      if (!value) return;
      try {
        await navigator.clipboard.writeText(value);
        announce(`Copied ${value}`);
      } catch {
        announce(`Could not copy. Select the value ${value} and copy it manually.`);
      }
    });
  }
  for (const button of document.querySelectorAll('[data-print]')) {
    button.hidden = false;
    button.addEventListener('click', () => window.print());
  }
})();
