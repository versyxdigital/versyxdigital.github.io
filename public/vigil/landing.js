for (const gallery of document.querySelectorAll('[data-gallery]')) {
  const tabList = gallery.querySelector('[data-gallery-tabs]');
  const tabs = [...tabList.querySelectorAll('a')];
  const panels = tabs.map(tab => document.getElementById(tab.hash.slice(1)));

  tabList.setAttribute('role', 'tablist');
  tabList.setAttribute('aria-label', 'Dashboard views');

  function select(active, focus = false) {
    tabs.forEach((tab, index) => {
      const selected = index === active;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panels[index].hidden = !selected;
    });
    if (focus) tabs[active].focus();
  }

  tabs.forEach((tab, index) => {
    const panel = panels[index];
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);

    tab.addEventListener('click', event => {
      if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      select(index);
    });

    tab.addEventListener('keydown', event => {
      let next;
      switch (event.key) {
        case 'ArrowLeft':
          next = (index + tabs.length - 1) % tabs.length;
          break;
        case 'ArrowRight':
          next = (index + 1) % tabs.length;
          break;
        case 'Home':
          next = 0;
          break;
        case 'End':
          next = tabs.length - 1;
          break;
        case ' ':
          next = index;
          break;
        default:
          return;
      }

      event.preventDefault();
      select(next, true);
    });
  });

  const initial = tabs.findIndex(tab => tab.hash === window.location.hash);
  select(Math.max(0, initial));
}
