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

    const activate = (hit: HTMLButtonElement) => {
      const idx = hit.dataset.paceHit;
      plot.style.setProperty("--tip-x", `${hit.dataset.x}%`);
      plot.style.setProperty("--tip-y", `${hit.dataset.y}%`);
      if (monthEl) monthEl.textContent = hit.dataset.month ?? "";
      if (stepsEl) stepsEl.textContent = hit.dataset.steps ?? "";
      if (metaEl) metaEl.textContent = hit.dataset.meta ?? "";

      dots.forEach((dot) =>
        dot.classList.toggle("is-active", dot.dataset.paceDot === idx),
      );
      crosshair?.classList.add("is-visible");
      tooltip?.classList.add("is-visible");
    };

    const clear = () => {
      dots.forEach((dot) => dot.classList.remove("is-active"));
      crosshair?.classList.remove("is-visible");
      tooltip?.classList.remove("is-visible");
    };

    hits.forEach((hit) => {
      hit.addEventListener("pointerenter", () => activate(hit));
      hit.addEventListener("focus", () => activate(hit));
      hit.addEventListener("click", () => activate(hit));
    });

    plot.querySelectorAll<HTMLElement>("[data-pace-empty]").forEach((empty) => {
      empty.addEventListener("pointerenter", clear);
    });

    plot.addEventListener("pointerleave", clear);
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

    const activate = (row: HTMLButtonElement) => {
      const idx = row.dataset.pyramidRow;
      const bar = row.querySelector<HTMLElement>(".pyramid-bar");
      const plotRect = plot.getBoundingClientRect();
      const rowRect = row.getBoundingClientRect();
      const barRect = bar?.getBoundingClientRect();
      const tipX = barRect
        ? barRect.left - plotRect.left + barRect.width * 0.65
        : rowRect.width * 0.5;
      const tipY = rowRect.top - plotRect.top;

      plot.style.setProperty("--tip-x", `${Math.round(tipX)}px`);
      plot.style.setProperty("--tip-y", `${Math.round(tipY)}px`);
      if (gradeEl) gradeEl.textContent = row.dataset.grade ?? "";
      if (topsEl) topsEl.textContent = row.dataset.tops ?? "";
      if (metaEl) metaEl.textContent = row.dataset.meta ?? "";

      plot.classList.add("has-active");
      rows.forEach((r) =>
        r.classList.toggle("is-active", r.dataset.pyramidRow === idx),
      );
      tooltip?.classList.add("is-visible");
    };

    const clear = () => {
      plot.classList.remove("has-active");
      rows.forEach((r) => r.classList.remove("is-active"));
      tooltip?.classList.remove("is-visible");
    };

    rows.forEach((row) => {
      row.addEventListener("pointerenter", () => activate(row));
      row.addEventListener("focus", () => activate(row));
      row.addEventListener("click", () => activate(row));
    });

    plot.addEventListener("pointerleave", clear);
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

export function initStats() {
  initPaceCharts();
  initGradePyramids();
}
