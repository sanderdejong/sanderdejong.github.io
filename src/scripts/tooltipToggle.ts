export function initTooltipToggle() {
  const selector = "[data-tooltip-trigger]";
  const triggers = document.querySelectorAll(selector);
  if (triggers.length === 0) return;

  const closeAll = (except?: Element | null) => {
    triggers.forEach((el) => {
      if (el !== except) el.removeAttribute("data-open");
    });
  };

  triggers.forEach((trigger) => {
    trigger.addEventListener("click", (event) => {
      event.stopPropagation();
      const isOpen = trigger.getAttribute("data-open") === "true";
      closeAll(trigger);
      if (isOpen) {
        trigger.removeAttribute("data-open");
      } else {
        trigger.setAttribute("data-open", "true");
      }
    });
  });

  document.addEventListener("pointerdown", (event) => {
    const target = event.target as Element | null;
    if (!target?.closest(selector)) {
      closeAll();
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      closeAll();
    }
  });
}
