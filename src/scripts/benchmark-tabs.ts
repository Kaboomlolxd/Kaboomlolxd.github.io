// Accessible keyboard-navigable benchmark tabs with progressive enhancement.
// Supports ArrowLeft/ArrowRight/Home/End, selection-follows-focus, and
// find-in-page reveal via beforematch where supported.

document.querySelectorAll<HTMLElement>('[data-bench-tabs]').forEach((container) => {
  const tablist = container.querySelector<HTMLElement>('[role="tablist"]');
  const tabs = [...container.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
  const panels = [...container.querySelectorAll<HTMLElement>('[role="tabpanel"]')];

  if (!tablist || tabs.length === 0 || tabs.length !== panels.length) return;

  function activate(targetIndex: number, moveFocus: boolean) {
    tabs.forEach((tab, index) => {
      const selected = index === targetIndex;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      if (selected && moveFocus) {
        tab.focus();
        tab.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      }
    });

    panels.forEach((panel, index) => {
      const selected = index === targetIndex;
      if (selected) {
        panel.hidden = false;
        panel.tabIndex = 0;
      } else {
        panel.setAttribute('hidden', 'until-found');
        panel.removeAttribute('tabindex');
      }
    });
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(index, false));
    tab.addEventListener('keydown', (event) => {
      let nextIndex = -1;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = tabs.length - 1;

      if (nextIndex !== -1) {
        event.preventDefault();
        activate(nextIndex, true);
      }
    });
  });

  panels.forEach((panel, index) => {
    panel.addEventListener('beforematch', () => activate(index, false));
  });
});
