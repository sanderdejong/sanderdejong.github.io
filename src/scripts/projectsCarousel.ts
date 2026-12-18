import { SLIDE_DURATION_MS, easeSlide } from "../utils/slideMotion";

export function initProjectsCarousel() {
  const carousel = document.querySelector<HTMLElement>(
    "[data-projects-carousel]",
  );
  const track = document.querySelector<HTMLElement>("[data-projects-track]");
  if (!carousel || !track || track.dataset.bound === "true") return;
  track.dataset.bound = "true";

  const prevBtn = document.querySelector<HTMLButtonElement>(
    "[data-projects-prev]",
  );
  const nextBtn = document.querySelector<HTMLButtonElement>(
    "[data-projects-next]",
  );
  const statusEl = document.querySelector<HTMLElement>(
    "[data-projects-status]",
  );
  const dots = Array.from(
    document.querySelectorAll<HTMLButtonElement>("[data-projects-jump]"),
  );
  const slides = Array.from(
    track.querySelectorAll<HTMLElement>(".project-slide"),
  );
  const total = slides.length;
  if (total === 0) return;

  const prefersReducedMotion = () =>
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let activeIndex = 0;
  let animRafId = 0;

  const cancelSlideAnimation = () => {
    if (!animRafId) return;
    window.cancelAnimationFrame(animRafId);
    animRafId = 0;
    delete track.dataset.sliding;
  };

  const announceSlide = (index: number) => {
    if (!statusEl) return;
    const heading = slides[index]?.querySelector("h3")?.textContent?.trim();
    statusEl.textContent = heading
      ? `Showing ${heading}, project ${index + 1} of ${total}`
      : `Showing project ${index + 1} of ${total}`;
  };

  const renderSlides = (index: number) => {
    slides.forEach((slide, i) => {
      slide.inert = i !== index;
    });
  };

  const counterEl = document.querySelector<HTMLElement>(
    "[data-projects-counter]",
  );

  const renderDots = (index: number) => {
    if (counterEl) counterEl.textContent = `${index + 1} / ${total}`;
    dots.forEach((btn, i) => {
      if (i === index) {
        btn.setAttribute("aria-current", "true");
      } else {
        btn.removeAttribute("aria-current");
      }
    });
  };

  const renderButtons = (index: number) => {
    if (prevBtn) prevBtn.disabled = index === 0;
    if (nextBtn) nextBtn.disabled = index === total - 1;
  };

  const renderState = (index: number, announce = false) => {
    const next = Math.max(0, Math.min(total - 1, index));
    const changed = next !== activeIndex;
    activeIndex = next;
    renderSlides(activeIndex);
    renderDots(activeIndex);
    renderButtons(activeIndex);
    if (announce && changed) announceSlide(activeIndex);
  };

  const scrollToIndex = (index: number, instant = false) => {
    const clamped = Math.max(0, Math.min(total - 1, index));
    if (clamped === activeIndex) return;
    activeIndex = clamped;
    renderSlides(clamped);
    renderDots(clamped);
    renderButtons(clamped);
    announceSlide(clamped);
    cancelSlideAnimation();

    const targetLeft = slides[clamped].offsetLeft - slides[0].offsetLeft;
    const startLeft = track.scrollLeft;

    if (
      instant ||
      prefersReducedMotion() ||
      Math.abs(targetLeft - startLeft) < 1
    ) {
      track.scrollLeft = targetLeft;
      return;
    }

    const startTime = performance.now();
    track.dataset.sliding = "true";

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / SLIDE_DURATION_MS);
      const currentTarget = slides[clamped].offsetLeft - slides[0].offsetLeft;
      track.scrollLeft =
        startLeft + (currentTarget - startLeft) * easeSlide(progress);

      if (progress < 1) {
        animRafId = window.requestAnimationFrame(step);
        return;
      }

      animRafId = 0;
      track.scrollLeft = currentTarget;
      delete track.dataset.sliding;
    };

    animRafId = window.requestAnimationFrame(step);
  };

  renderSlides(0);

  prevBtn?.addEventListener("click", () => scrollToIndex(activeIndex - 1));
  nextBtn?.addEventListener("click", () => scrollToIndex(activeIndex + 1));
  dots.forEach((btn, i) =>
    btn.addEventListener("click", () => scrollToIndex(i)),
  );

  track.addEventListener("wheel", cancelSlideAnimation, { passive: true });
  track.addEventListener("touchstart", cancelSlideAnimation, {
    passive: true,
  });

  carousel.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      scrollToIndex(activeIndex - 1, true);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      scrollToIndex(activeIndex + 1, true);
    }
  });

  let rafId = 0;
  track.addEventListener(
    "scroll",
    () => {
      if (animRafId || rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        if (animRafId) return;
        const slideWidth = track.clientWidth;
        if (slideWidth <= 0) return;
        const current = Math.round(track.scrollLeft / slideWidth);
        renderState(current, true);
      });
    },
    { passive: true },
  );

  track.addEventListener("scrollend", () => {
    if (animRafId) return;
    const slideWidth = track.clientWidth;
    if (slideWidth > 0) {
      renderState(Math.round(track.scrollLeft / slideWidth));
    }
  });

  renderState(0);
}
