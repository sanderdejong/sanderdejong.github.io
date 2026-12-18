export function initInputTracking() {
  // Suppress :focus-visible rings after touch/pointer interactions (including dialog open/close),
  // while immediately restoring them on any keyboard navigation.
  window.addEventListener(
    "pointerdown",
    () => {
      document.documentElement.dataset.input = "pointer";
    },
    { capture: true, passive: true },
  );
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (
        event.key === "Shift" ||
        event.key === "Control" ||
        event.key === "Alt" ||
        event.key === "Meta"
      )
        return;
      delete document.documentElement.dataset.input;
    },
    { capture: true },
  );
}
