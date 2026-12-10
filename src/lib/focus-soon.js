// Moves focus once React has drawn the next screen. Used when the button the
// user pressed disappears (Cancel, Back, Start over), so keyboard focus lands
// somewhere useful instead of falling back to the top of the page.
// Picks the first matching element that is visible and enabled.
export function focusSoon(...selectors) {
  requestAnimationFrame(() => {
    for (const selector of selectors) {
      const target = [...document.querySelectorAll(selector)].find(
        (el) => !el.disabled && el.getClientRects().length > 0,
      );
      if (target) {
        target.focus();
        return;
      }
    }
  });
}

// The tools mark their main "Create" button with data-primary-action.
export const PRIMARY_ACTION = "[data-primary-action]";
// The file input is visually hidden, so it's found by type, not visibility.
export const FILE_INPUT = 'input[type="file"]';