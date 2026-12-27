/**
 * Security utilities to protect frontend source code and browser inspection.
 */

export function initSecurity(): void {
  // 1. Prevent Right-Click Context Menu
  document.addEventListener('contextmenu', (e: MouseEvent) => {
    e.preventDefault();
  }, false);

  // 2. Prevent Developer Tool Keyboard Shortcuts
  document.addEventListener('keydown', (e: KeyboardEvent) => {
    // F12 key
    if (e.key === 'F12' || e.keyCode === 123) {
      e.preventDefault();
      return false;
    }

    // Ctrl+Shift+I (Inspect), Ctrl+Shift+J (Console), Ctrl+Shift+C (Select Element)
    if (e.ctrlKey && e.shiftKey && (e.key === 'I' || e.key === 'i' || e.key === 'J' || e.key === 'j' || e.key === 'C' || e.key === 'c')) {
      e.preventDefault();
      return false;
    }

    // Cmd+Option+I, Cmd+Option+J, Cmd+Option+C (Mac)
    if (e.metaKey && e.altKey && (e.key === 'I' || e.key === 'i' || e.key === 'J' || e.key === 'j' || e.key === 'C' || e.key === 'c')) {
      e.preventDefault();
      return false;
    }

    // Ctrl+U / Cmd+Option+U (View Source)
    if ((e.ctrlKey && (e.key === 'U' || e.key === 'u')) || (e.metaKey && e.altKey && (e.key === 'U' || e.key === 'u'))) {
      e.preventDefault();
      return false;
    }
  }, false);

  // 3. Suppress Console Output in Production
  if (import.meta.env.PROD || true) {
    const noop = () => {};
    window.console.log = noop;
    window.console.info = noop;
    window.console.warn = noop;
    window.console.debug = noop;
    window.console.trace = noop;
  }
}
