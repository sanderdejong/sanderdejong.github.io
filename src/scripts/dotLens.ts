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

export function initDotLens() {
  if (
    !window.matchMedia("(hover: hover) and (pointer: fine)").matches ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  ) {
    return;
  }

  const RADIUS = 170;
  const SIZE = RADIUS * 2 + 24;
  const HALF = SIZE / 2;
  const STEP = 20;
  const MAX_PUSH = 2.2;

  const clip = document.createElement("div");
  clip.className = "page-lens-clip";
  clip.setAttribute("aria-hidden", "true");
  const canvas = document.createElement("canvas");
  canvas.className = "dot-lens-canvas";
  canvas.style.width = `${SIZE}px`;
  canvas.style.height = `${SIZE}px`;
  clip.appendChild(canvas);
  document.body.prepend(clip);
  const ctx = canvas.getContext("2d");

  // Resolve CSS tokens (including light-dark() and color-mix()) to canvas-ready colors.
  const probe = document.createElement("span");
  probe.style.cssText = "position:fixed;visibility:hidden;pointer-events:none;";
  document.body.appendChild(probe);

  const resolveColor = (expr: string) => {
    probe.style.color = "";
    probe.style.color = expr;
    return getComputedStyle(probe).color;
  };

  const zeroAlpha = (c: string) => {
    const rgb = c.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/);
    if (rgb) return `rgba(${rgb[1]}, ${rgb[2]}, ${rgb[3]}, 0)`;
    if (c.includes("/")) return c.replace(/\/[^)]+\)/, "/ 0)");
    return c.replace(/\)$/, " / 0)");
  };

  let palette = {
    paper: "",
    paperClear: "",
    dot: "",
    accent: "",
  };
  let coverGradient: CanvasGradient | null = null;

  const syncPalette = () => {
    const paper = resolveColor("var(--color-paper)");
    palette = {
      paper,
      paperClear: zeroAlpha(paper),
      dot: resolveColor("var(--color-dot)"),
      accent: resolveColor(
        "color-mix(in oklab, var(--color-accent) 44%, transparent)",
      ),
    };
    if (ctx) {
      const gradient = ctx.createRadialGradient(
        HALF,
        HALF,
        0,
        HALF,
        HALF,
        RADIUS,
      );
      gradient.addColorStop(0, palette.paper);
      gradient.addColorStop(0.76, palette.paper);
      gradient.addColorStop(1, palette.paperClear);
      coverGradient = gradient;
    }
  };

  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let bodyHeight = document.body.scrollHeight;
  let pageWidth = document.body.clientWidth || window.innerWidth;
  const resizeCanvas = () => {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    bodyHeight = document.body.scrollHeight;
    pageWidth = document.body.clientWidth || window.innerWidth;
    canvas.width = Math.round(SIZE * dpr);
    canvas.height = Math.round(SIZE * dpr);
  };

  syncPalette();
  resizeCanvas();

  const STIFFNESS = 240;
  const DAMPING = 26;

  let targetClientX = -999;
  let targetClientY = -999;
  let springClientX = -999;
  let springClientY = -999;
  let vx = 0;
  let vy = 0;
  let lastTime = 0;
  let initialized = false;
  let pointerActive = false;
  let visible = false;
  let frame = 0;

  const edgeAlpha = (px: number, py: number) => {
    const xFrac = px / pageWidth;
    const horiz = Math.min(1, xFrac / 0.18, (1 - xFrac) / 0.18);
    if (horiz <= 0) return 0;
    const vert = Math.min(1, py / 180, (bodyHeight - py) / 180);
    return vert <= 0 ? 0 : horiz * vert;
  };

  const render = (now: number) => {
    frame = 0;
    if (!ctx) return;

    if (!pointerActive) {
      if (visible) {
        visible = false;
        canvas.classList.remove("is-active");
      }
      return;
    }

    const dt = lastTime ? Math.min((now - lastTime) / 1000, 0.05) : 0;
    lastTime = now;

    if (dt > 0) {
      const ax = (targetClientX - springClientX) * STIFFNESS - vx * DAMPING;
      const ay = (targetClientY - springClientY) * STIFFNESS - vy * DAMPING;
      vx += ax * dt;
      vy += ay * dt;
      springClientX += vx * dt;
      springClientY += vy * dt;
    }

    const settled =
      Math.hypot(targetClientX - springClientX, targetClientY - springClientY) <
        0.15 && Math.hypot(vx, vy) < 0.5;

    if (settled) {
      springClientX = targetClientX;
      springClientY = targetClientY;
      vx = 0;
      vy = 0;
      lastTime = 0;
    }

    const pageX = springClientX + window.scrollX;
    const pageY = springClientY + window.scrollY;
    const inRange =
      pageY >= -RADIUS &&
      pageY <= bodyHeight + RADIUS &&
      pageX >= -RADIUS &&
      pageX <= pageWidth + RADIUS;

    if (!inRange) {
      if (visible) {
        visible = false;
        canvas.classList.remove("is-active");
      }
      if (!settled) scheduleRender();
      return;
    }

    const originX = pageX - HALF;
    const originY = pageY - HALF;

    canvas.style.transform = `translate3d(${originX}px, ${originY}px, 0)`;
    if (!visible) {
      visible = true;
      canvas.classList.add("is-active");
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, SIZE, SIZE);

    // Softly cover the static base dots inside the lens so distorted dots never double up.
    if (coverGradient) {
      ctx.fillStyle = coverGradient;
      ctx.fillRect(0, 0, SIZE, SIZE);
    }

    // Grid origin matches CSS `background-position: 50% 0` (20px tiles with dot center at +10px).
    const gridOriginX = pageWidth / 2;
    const kStart = Math.floor((pageX - RADIUS - gridOriginX) / STEP);
    const kEnd = Math.ceil((pageX + RADIUS - gridOriginX) / STEP);
    const mStart = Math.floor((pageY - RADIUS - 10) / STEP);
    const mEnd = Math.ceil((pageY + RADIUS - 10) / STEP);

    for (let k = kStart; k <= kEnd; k++) {
      const gx = gridOriginX + k * STEP;
      const dx = gx - pageX;
      for (let m = mStart; m <= mEnd; m++) {
        const gy = 10 + m * STEP;
        const dy = gy - pageY;
        const dist = Math.hypot(dx, dy);
        if (dist >= RADIUS) continue;

        const ea = edgeAlpha(gx, gy);
        if (ea <= 0.01) continue;

        const u = 1 - dist / RADIUS;
        const ease = u * u * (3 - 2 * u);

        const push = dist > 0.001 ? Math.sin(Math.PI * u) * MAX_PUSH : 0;
        const nx = dist > 0.001 ? dx / dist : 0;
        const ny = dist > 0.001 ? dy / dist : 0;

        const cx = gx + nx * push - originX;
        const cy = gy + ny * push - originY;
        const radius = 1 + ease * 0.45;

        ctx.globalAlpha = ea * (1 - ease * 0.45);
        ctx.fillStyle = palette.dot;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, 0, Math.PI * 2);
        ctx.fill();

        if (ease > 0.02) {
          ctx.globalAlpha = ea * ease;
          ctx.fillStyle = palette.accent;
          ctx.beginPath();
          ctx.arc(cx, cy, radius, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;

    if (!settled) scheduleRender();
  };

  const scheduleRender = () => {
    if (!frame) frame = requestAnimationFrame(render);
  };

  window.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      targetClientX = e.clientX;
      targetClientY = e.clientY;
      if (!initialized) {
        springClientX = e.clientX;
        springClientY = e.clientY;
        vx = 0;
        vy = 0;
        initialized = true;
      }
      pointerActive = true;
      scheduleRender();
    },
    { passive: true },
  );

  window.addEventListener(
    "scroll",
    () => {
      if (pointerActive) scheduleRender();
    },
    { passive: true },
  );

  document.documentElement.addEventListener("pointerleave", () => {
    pointerActive = false;
    initialized = false;
    visible = false;
    vx = 0;
    vy = 0;
    lastTime = 0;
    if (frame) {
      cancelAnimationFrame(frame);
      frame = 0;
    }
    canvas.classList.remove("is-active");
  });

  window.addEventListener(
    "resize",
    () => {
      resizeCanvas();
      if (pointerActive) scheduleRender();
    },
    { passive: true },
  );

  document.fonts?.ready.then(resizeCanvas);
  if ("ResizeObserver" in window) {
    new ResizeObserver(resizeCanvas).observe(document.body);
  }

  new MutationObserver(() => {
    syncPalette();
    if (pointerActive) scheduleRender();
  }).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });
}
