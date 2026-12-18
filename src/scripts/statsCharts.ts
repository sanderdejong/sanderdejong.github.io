function positionTooltip(
  tooltip: HTMLElement,
  plotWidth: number,
  rawX: number,
  rawY: number,
  offsetY: number,
) {
  const halfWidth = Math.max(78, tooltip.offsetWidth / 2);
  const clampedX = Math.max(
    halfWidth,
    Math.min(Math.max(halfWidth, plotWidth - halfWidth), rawX),
  );
  tooltip.style.transform = `translate3d(${clampedX.toFixed(1)}px, ${rawY.toFixed(1)}px, 0) translate(-50%, calc(-100% - ${offsetY}px))`;
}

function initPaceCharts() {
  document.querySelectorAll<HTMLElement>("[data-pace-plot]").forEach((plot) => {
    if (plot.dataset.paceReady) return;
    plot.dataset.paceReady = "true";

    const hits = Array.from(
      plot.querySelectorAll<HTMLButtonElement>("[data-pace-hit]"),
    );
    const dots = Array.from(
      plot.querySelectorAll<HTMLElement>("[data-pace-dot]"),
    );
    const crosshair = plot.querySelector<HTMLElement>("[data-pace-crosshair]");
    const tooltip = plot.querySelector<HTMLElement>("[data-pace-tooltip]");
    const monthEl = plot.querySelector<HTMLElement>("[data-pace-month]");
    const stepsEl = plot.querySelector<HTMLElement>("[data-pace-steps]");
    const metaEl = plot.querySelector<HTMLElement>("[data-pace-meta]");

    let activeHit: HTMLButtonElement | null = null;
    let snapRaf = 0;

    const cancelSnap = () => {
      if (!snapRaf) return;
      cancelAnimationFrame(snapRaf);
      snapRaf = 0;
    };

    const onOutsidePointerDown = (event: PointerEvent) => {
      if (!plot.contains(event.target as Node | null)) clear();
    };

    const clear = () => {
      if (!activeHit) return;
      activeHit = null;
      cancelSnap();
      document.removeEventListener("pointerdown", onOutsidePointerDown);
      dots.forEach((dot) => dot.classList.remove("is-active"));
      crosshair?.classList.remove("is-visible");
      tooltip?.classList.remove("is-visible");
    };

    const activate = (hit: HTMLButtonElement) => {
      const idx = hit.dataset.paceHit;
      const wasVisible = activeHit !== null;
      activeHit = hit;

      if (monthEl) monthEl.textContent = hit.dataset.month ?? "";
      if (stepsEl) stepsEl.textContent = hit.dataset.steps ?? "";
      if (metaEl) metaEl.textContent = hit.dataset.meta ?? "";

      const plotW = plot.clientWidth;
      const plotH = plot.clientHeight;
      const xPx = (Number(hit.dataset.x ?? 50) / 100) * plotW;
      const yPx = (Number(hit.dataset.y ?? 50) / 100) * plotH;

      if (!wasVisible) {
        cancelSnap();
        if (tooltip) tooltip.dataset.snap = "true";
        if (crosshair) crosshair.dataset.snap = "true";
        document.addEventListener("pointerdown", onOutsidePointerDown);
      }

      if (crosshair) {
        crosshair.style.transform = `translate3d(${xPx.toFixed(1)}px, 0, 0)`;
      }
      if (tooltip) {
        positionTooltip(tooltip, plotW, xPx, yPx, 18);
      }

      dots.forEach((dot) =>
        dot.classList.toggle("is-active", dot.dataset.paceDot === idx),
      );
      crosshair?.classList.add("is-visible");
      tooltip?.classList.add("is-visible");

      if (!wasVisible) {
        snapRaf = requestAnimationFrame(() => {
          snapRaf = requestAnimationFrame(() => {
            snapRaf = 0;
            if (tooltip) delete tooltip.dataset.snap;
            if (crosshair) delete crosshair.dataset.snap;
          });
        });
      }
    };

    hits.forEach((hit) => {
      hit.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "touch") return;
        activate(hit);
      });
      hit.addEventListener("focus", () => activate(hit));
      hit.addEventListener("pointerdown", (event) => {
        if (event.pointerType !== "touch") return;
        if (activeHit === hit) {
          event.preventDefault();
          clear();
          hit.blur();
        } else {
          activate(hit);
        }
      });
      hit.addEventListener("click", (event) => {
        if (event.detail === 0) activate(hit);
      });
    });

    plot.querySelectorAll<HTMLElement>("[data-pace-empty]").forEach((empty) => {
      empty.addEventListener("pointerenter", clear);
    });

    plot.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "touch") return;
      clear();
    });
    plot.addEventListener("focusout", (event) => {
      if (!plot.contains(event.relatedTarget as Node | null)) clear();
    });
    plot.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        clear();
        (document.activeElement as HTMLElement | null)?.blur();
      }
    });
  });
}

function initGradePyramids() {
  document.querySelectorAll<HTMLElement>("[data-pyramid]").forEach((plot) => {
    if (plot.dataset.pyramidReady) return;
    plot.dataset.pyramidReady = "true";

    const rows = Array.from(
      plot.querySelectorAll<HTMLButtonElement>("[data-pyramid-row]"),
    );
    const tooltip = plot.querySelector<HTMLElement>("[data-pyramid-tooltip]");
    const gradeEl = plot.querySelector<HTMLElement>("[data-pyramid-grade]");
    const topsEl = plot.querySelector<HTMLElement>("[data-pyramid-tops]");
    const metaEl = plot.querySelector<HTMLElement>("[data-pyramid-meta]");

    let activeRow: HTMLButtonElement | null = null;
    let snapRaf = 0;

    const cancelSnap = () => {
      if (!snapRaf) return;
      cancelAnimationFrame(snapRaf);
      snapRaf = 0;
    };

    const onOutsidePointerDown = (event: PointerEvent) => {
      if (!plot.contains(event.target as Node | null)) clear();
    };

    const clear = () => {
      if (!activeRow) return;
      activeRow = null;
      cancelSnap();
      document.removeEventListener("pointerdown", onOutsidePointerDown);
      plot.classList.remove("has-active");
      rows.forEach((r) => r.classList.remove("is-active"));
      tooltip?.classList.remove("is-visible");
    };

    const activate = (row: HTMLButtonElement) => {
      const idx = row.dataset.pyramidRow;
      const wasVisible = activeRow !== null;
      activeRow = row;

      if (gradeEl) gradeEl.textContent = row.dataset.grade ?? "";
      if (topsEl) topsEl.textContent = row.dataset.tops ?? "";
      if (metaEl) metaEl.textContent = row.dataset.meta ?? "";

      const bar = row.querySelector<HTMLElement>(".pyramid-bar");
      const plotRect = plot.getBoundingClientRect();
      const rowRect = row.getBoundingClientRect();
      const barRect = bar?.getBoundingClientRect();
      const tipX = barRect
        ? barRect.left - plotRect.left + barRect.width * 0.65
        : rowRect.width * 0.5;
      const tipY = rowRect.top - plotRect.top;

      if (!wasVisible) {
        cancelSnap();
        if (tooltip) tooltip.dataset.snap = "true";
        document.addEventListener("pointerdown", onOutsidePointerDown);
      }

      if (tooltip) {
        positionTooltip(tooltip, plotRect.width, tipX, tipY, 10);
      }

      plot.classList.add("has-active");
      rows.forEach((r) =>
        r.classList.toggle("is-active", r.dataset.pyramidRow === idx),
      );
      tooltip?.classList.add("is-visible");

      if (!wasVisible) {
        snapRaf = requestAnimationFrame(() => {
          snapRaf = requestAnimationFrame(() => {
            snapRaf = 0;
            if (tooltip) delete tooltip.dataset.snap;
          });
        });
      }
    };

    rows.forEach((row) => {
      row.addEventListener("pointerenter", (event) => {
        if (event.pointerType === "touch") return;
        activate(row);
      });
      row.addEventListener("focus", () => activate(row));
      row.addEventListener("pointerdown", (event) => {
        if (event.pointerType !== "touch") return;
        if (activeRow === row) {
          event.preventDefault();
          clear();
          row.blur();
        } else {
          activate(row);
        }
      });
      row.addEventListener("click", (event) => {
        if (event.detail === 0) activate(row);
      });
    });

    plot.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "touch") return;
      clear();
    });
    plot.addEventListener("focusout", (event) => {
      if (!plot.contains(event.relatedTarget as Node | null)) clear();
    });
    plot.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        clear();
        (document.activeElement as HTMLElement | null)?.blur();
      }
    });
  });
}

interface CountUpItem {
  el: HTMLElement;
  originalText: string;
  target: number;
  decimals: number;
  useGrouping: boolean;
  suffix: string;
}

function parseCountUp(el: HTMLElement): CountUpItem | null {
  const originalText = (el.textContent ?? "").trim();
  const match = /^([\d,]+(?:\.(\d+))?)(.*)$/.exec(originalText);
  if (!match) return null;
  const target = Number(match[1].replace(/,/g, ""));
  if (!Number.isFinite(target) || target === 0) return null;
  return {
    el,
    originalText,
    target,
    decimals: match[2]?.length ?? 0,
    useGrouping: match[1].includes(","),
    suffix: match[3] ?? "",
  };
}

function formatCountUp(value: number, item: CountUpItem): string {
  const formatted = item.useGrouping
    ? value.toLocaleString("en-US", {
        minimumFractionDigits: item.decimals,
        maximumFractionDigits: item.decimals,
      })
    : value.toFixed(item.decimals);
  return `${formatted}${item.suffix}`;
}

function easeGentleReveal(t: number): number {
  const smooth = t * t * (3 - 2 * t);
  const easeOut = 1 - Math.pow(1 - t, 3);
  return smooth * 0.8 + easeOut * 0.2;
}

function runCountUps(items: CountUpItem[], durationMs = 1250) {
  if (items.length === 0) return;
  const startTime = performance.now();

  for (const item of items) {
    item.el.dataset.countState = "active";
  }

  const step = (now: number) => {
    const t = Math.min(1, (now - startTime) / durationMs);
    const eased = easeGentleReveal(t);

    for (const item of items) {
      if (t >= 1) {
        item.el.textContent = item.originalText;
        item.el.style.minWidth = "";
      } else {
        const current =
          item.decimals > 0
            ? item.target * eased
            : Math.round(item.target * eased);
        item.el.textContent = formatCountUp(current, item);
      }
    }

    if (t < 1) {
      requestAnimationFrame(step);
    }
  };

  requestAnimationFrame(step);
}

function initChartReveals() {
  if (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    !("IntersectionObserver" in window)
  ) {
    return;
  }

  const targets = Array.from(
    document.querySelectorAll<HTMLElement>("[data-chart-reveal]"),
  ).filter((el) => !el.dataset.revealReady);
  if (targets.length === 0) return;

  const observed = new Map<
    HTMLElement,
    { plot: HTMLElement; items: CountUpItem[] }
  >();
  const viewCutoff = window.innerHeight * 0.9;

  for (const plot of targets) {
    plot.dataset.revealReady = "true";
    const card = plot.closest<HTMLElement>("section") ?? plot;
    const rect = card.getBoundingClientRect();
    if (rect.top > viewCutoff) {
      plot.dataset.reveal = "pending";

      const items = Array.from(
        card.querySelectorAll<HTMLElement>("[data-count-up]"),
      )
        .map(parseCountUp)
        .filter((item): item is CountUpItem => item !== null);
      for (const item of items) {
        const width = Math.ceil(item.el.getBoundingClientRect().width);
        if (width > 0) item.el.style.minWidth = `${width}px`;
        item.el.dataset.countState = "pending";
        item.el.textContent = formatCountUp(0, item);
      }
      observed.set(card, { plot, items });
    }
  }

  if (observed.size === 0) return;

  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const card = entry.target as HTMLElement;
        const record = observed.get(card);
        if (record) {
          record.plot.dataset.reveal = "visible";
          runCountUps(record.items, 1250);
          observed.delete(card);
        }
        observer.unobserve(card);
      }
    },
    { threshold: 0.3, rootMargin: "0px 0px -40px 0px" },
  );

  for (const card of observed.keys()) observer.observe(card);
}

export function initStats() {
  initPaceCharts();
  initGradePyramids();
  initChartReveals();
}
