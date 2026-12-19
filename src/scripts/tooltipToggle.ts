export function initTooltipToggle() {
  const selector = "[data-tooltip-trigger]";
  const triggers = document.querySelectorAll(selector);
  if (triggers.length === 0) return;

  const getTooltip = (trigger: Element) => {
    const describedBy = trigger.getAttribute("aria-describedby");
    if (describedBy) {
      return document.getElementById(describedBy);
    }
    return trigger.querySelector<HTMLElement>(".stat-tooltip");
  };

  const clampTooltip = (trigger: Element) => {
    const tooltip = getTooltip(trigger);
    if (!tooltip) return;

    tooltip.style.setProperty("--tooltip-shift", "0px");
    const rect = tooltip.getBoundingClientRect();
    const margin = 16;
    let shift = 0;

    if (rect.left < margin) {
      shift = margin - rect.left;
    } else if (rect.right > window.innerWidth - margin) {
      shift = window.innerWidth - margin - rect.right;
    }

    if (shift !== 0) {
      tooltip.style.setProperty("--tooltip-shift", `${Math.round(shift)}px`);
    }
  };

  const closeAll = (except?: Element | null) => {
    triggers.forEach((el) => {
      if (el !== except) el.removeAttribute("data-open");
    });
  };

  triggers.forEach((trigger) => {
    trigger.addEventListener("pointerenter", () => {
      closeAll(trigger);
      clampTooltip(trigger);
    });
    trigger.addEventListener("pointerleave", () =>
      trigger.removeAttribute("data-dismissed"),
    );
    trigger.addEventListener("focus", () => {
      closeAll(trigger);
      clampTooltip(trigger);
    });
    trigger.addEventListener("blur", () =>
      trigger.removeAttribute("data-dismissed"),
    );
    trigger.addEventListener("click", (event) => {
      event.stopPropagation();
      const isOpen = trigger.getAttribute("data-open") === "true";
      closeAll(trigger);
      if (isOpen) {
        trigger.removeAttribute("data-open");
      } else {
        trigger.removeAttribute("data-dismissed");
        clampTooltip(trigger);
        trigger.setAttribute("data-open", "true");
      }
    });
  });

  window.addEventListener("resize", () => {
    triggers.forEach((trigger) => {
      if (trigger.getAttribute("data-open") === "true") {
        clampTooltip(trigger);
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
      triggers.forEach((el) => {
        const wasActive =
          el.getAttribute("data-open") === "true" ||
          el.matches(":hover") ||
          el.matches(":focus-visible");
        el.removeAttribute("data-open");
        if (wasActive) {
          el.setAttribute("data-dismissed", "true");
        }
      });
    }
  });
}
