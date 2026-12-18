import { SLIDE_DURATION_MS, easeSlide } from "../utils/slideMotion";

export interface SerializedPhoto {
  id: string;
  title: string;
  alt: string;
  src: string | null;
  thumbSrc: string | null;
  width: number | null;
  height: number | null;
  aspect: string;
  location: string | null;
  date: string | null;
  camera: string | null;
  lens: string | null;
  settings: string | null;
}

export interface SerializedCategory {
  slug: string;
  title: string;
  summary: string;
  photos: SerializedPhoto[];
}

export function initPhotographyGallery() {
  const dialog = document.getElementById(
    "photo-dialog",
  ) as HTMLDialogElement | null;
  const dataEl = document.getElementById("photo-categories-data");
  if (!dialog || !dataEl || dialog.dataset.bound === "true") return;
  dialog.dataset.bound = "true";

  let categories: SerializedCategory[] = [];
  try {
    categories = JSON.parse(dataEl.textContent || "[]");
  } catch {
    return;
  }

  const titleEl = document.getElementById("photo-dialog-title");
  const counterEl = dialog.querySelector<HTMLElement>("[data-photo-counter]");
  const statusEl = dialog.querySelector<HTMLElement>("[data-photo-status]");
  const scrimEl = dialog.querySelector<HTMLElement>("[data-photo-scrim]");
  const stageEl = dialog.querySelector<HTMLElement>("[data-photo-stage]");
  const chromeEls = Array.from(
    dialog.querySelectorAll<HTMLElement>("[data-photo-chrome]"),
  );
  const mediaEl = dialog.querySelector<HTMLElement>("[data-photo-media]");
  const thumbsEl = dialog.querySelector<HTMLElement>("[data-photo-thumbs]");
  const prevBtn = dialog.querySelector<HTMLButtonElement>("[data-photo-prev]");
  const nextBtn = dialog.querySelector<HTMLButtonElement>("[data-photo-next]");
  const closeBtn =
    dialog.querySelector<HTMLButtonElement>("[data-photo-close]");

  let activeCategory: SerializedCategory | null = null;
  let activeIndex = 0;
  let lastTrigger: HTMLButtonElement | null = null;
  let openToken = 0;
  let animRafId = 0;
  const imageCache = new Map<string, Promise<HTMLImageElement>>();

  const syncWatermarkFit = () => {
    if (!mediaEl) return;
    mediaEl
      .querySelectorAll<HTMLElement>(".photo-watermark")
      .forEach((watermark) => {
        const gear = watermark.querySelector<HTMLElement>(
          ".photo-watermark-gear",
        );
        if (!gear) return;
        delete watermark.dataset.compact;
        if (gear.scrollWidth > gear.clientWidth + 1) {
          watermark.dataset.compact = "true";
        }
      });
  };

  const buildWatermark = (photo: SerializedPhoto) => {
    const primaryParts = [photo.location, photo.date].filter(
      Boolean,
    ) as string[];
    const gearParts = [photo.camera, photo.lens, photo.settings].filter(
      Boolean,
    ) as string[];
    if (primaryParts.length === 0 && gearParts.length === 0) return null;

    const watermark = document.createElement("figcaption");
    watermark.className = "photo-watermark";

    if (primaryParts.length > 0) {
      const primary = document.createElement("span");
      primary.className = "photo-watermark-primary";
      primaryParts.forEach((part, idx) => {
        const span = document.createElement("span");
        span.className =
          idx === 0 && photo.location
            ? "photo-watermark-location"
            : "photo-watermark-date";
        span.textContent = part;
        primary.appendChild(span);
      });
      watermark.appendChild(primary);
    }

    if (gearParts.length > 0) {
      const gear = document.createElement("span");
      gear.className = "photo-watermark-gear";
      gearParts.forEach((part) => {
        const span = document.createElement("span");
        span.textContent = part;
        gear.appendChild(span);
      });
      watermark.appendChild(gear);
    }

    return watermark;
  };

  const settledPhotos = new Set<string>();

  const preloadPhoto = (
    src: string,
    alt: string,
    width: number | null,
    height: number | null,
  ) => {
    const existing = imageCache.get(src);
    if (existing) return existing;

    const promise = new Promise<HTMLImageElement>((resolve) => {
      const img = new Image();
      img.className = "photo-stage-img";
      img.alt = alt;
      img.draggable = false;
      if (width) img.width = width;
      if (height) img.height = height;
      img.decoding = "async";
      img.src = src;

      const finish = () => {
        settledPhotos.add(src);
        resolve(img);
      };
      if (img.complete && img.naturalWidth > 0) {
        finish();
      } else if (typeof img.decode === "function") {
        img.decode().then(finish, finish);
      } else {
        img.addEventListener("load", finish, { once: true });
        img.addEventListener("error", finish, { once: true });
      }
    });

    imageCache.set(src, promise);
    return promise;
  };

  const thumbCache = new Set<string>();
  const preloadThumb = (src: string | null) => {
    if (!src || thumbCache.has(src)) return;
    thumbCache.add(src);
    const img = new Image();
    img.decoding = "async";
    img.src = src;
  };

  const preloadCategory = (category: SerializedCategory) => {
    for (const photo of category.photos) {
      preloadThumb(photo.thumbSrc);
      if (photo.src) {
        preloadPhoto(photo.src, photo.alt, photo.width, photo.height);
      }
    }
  };

  const preloadAdjacent = (category: SerializedCategory, index: number) => {
    const total = category.photos.length;
    if (total <= 1) return;
    const neighborIndices = new Set([
      (index - 1 + total) % total,
      (index + 1) % total,
    ]);
    for (const i of neighborIndices) {
      const neighbor = category.photos[i];
      if (neighbor?.src) {
        preloadPhoto(
          neighbor.src,
          neighbor.alt,
          neighbor.width,
          neighbor.height,
        );
      }
    }
  };

  const updateThumbFades = () => {
    if (!thumbsEl) return;
    const maxScroll = thumbsEl.scrollWidth - thumbsEl.clientWidth;
    if (maxScroll <= 1) {
      delete thumbsEl.dataset.fadeLeft;
      delete thumbsEl.dataset.fadeRight;
      return;
    }
    if (thumbsEl.scrollLeft > 2) {
      thumbsEl.dataset.fadeLeft = "true";
    } else {
      delete thumbsEl.dataset.fadeLeft;
    }
    if (thumbsEl.scrollLeft < maxScroll - 2) {
      thumbsEl.dataset.fadeRight = "true";
    } else {
      delete thumbsEl.dataset.fadeRight;
    }
  };

  thumbsEl?.addEventListener("scroll", updateThumbFades, { passive: true });
  window.addEventListener("resize", () => {
    if (dialog.open) {
      if (mediaEl && !animRafId) {
        mediaEl.scrollLeft = activeIndex * mediaEl.clientWidth;
      }
      updateThumbFades();
      syncWatermarkFit();
    }
  });

  const cancelSlideAnimation = () => {
    if (!animRafId) return;
    window.cancelAnimationFrame(animRafId);
    animRafId = 0;
    if (mediaEl) delete mediaEl.dataset.sliding;
  };

  const buildStageFrame = async (
    photo: SerializedPhoto,
  ): Promise<HTMLElement> => {
    if (photo.src) {
      const wasReady = settledPhotos.has(photo.src);
      const loadedImg = await preloadPhoto(
        photo.src,
        photo.alt,
        photo.width,
        photo.height,
      );
      const frame = document.createElement("div");
      frame.className = "photo-frame";
      // Only bridge photos that arrive late; cached ones appear instantly.
      if (!wasReady) frame.dataset.lateLoad = "";
      const displayImg = loadedImg.cloneNode(false) as HTMLImageElement;
      displayImg.alt = photo.alt;
      displayImg.draggable = false;
      frame.appendChild(displayImg);
      const watermark = buildWatermark(photo);
      if (watermark) frame.appendChild(watermark);
      return frame;
    }

    const frame = document.createElement("div");
    frame.className = "photo-stage-placeholder";
    frame.style.aspectRatio = photo.aspect;

    const label = document.createElement("span");
    label.className = "photo-stage-placeholder-title";
    label.textContent = photo.title;

    const hint = document.createElement("span");
    hint.className = "photo-stage-placeholder-hint";
    hint.textContent = `${photo.aspect.replace(/\s+/g, "")} frame`;

    frame.append(label, hint);
    return frame;
  };

  const syncPhotoChrome = (index: number) => {
    if (!activeCategory || !counterEl || !thumbsEl) return;
    const total = activeCategory.photos.length;
    if (total === 0) return;

    const clamped = Math.max(0, Math.min(total - 1, index));
    activeIndex = clamped;
    const photo = activeCategory.photos[activeIndex];

    counterEl.textContent = `${activeIndex + 1} / ${total}`;
    if (statusEl) {
      statusEl.textContent = `${photo.title}, photo ${activeIndex + 1} of ${total}`;
    }

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    thumbsEl
      .querySelectorAll<HTMLButtonElement>("[data-photo-thumb]")
      .forEach((btn, i) => {
        if (i === activeIndex) {
          btn.setAttribute("aria-current", "true");
          btn.scrollIntoView({
            behavior: reducedMotion ? "auto" : "smooth",
            inline: "center",
            block: "nearest",
          });
        } else {
          btn.removeAttribute("aria-current");
        }
      });

    if (prevBtn) prevBtn.disabled = activeIndex <= 0 || total <= 1;
    if (nextBtn) nextBtn.disabled = activeIndex >= total - 1 || total <= 1;
    preloadAdjacent(activeCategory, activeIndex);
    requestAnimationFrame(updateThumbFades);
  };

  const scrollToPhoto = (index: number, instant = false) => {
    if (!activeCategory || !mediaEl) return;
    const total = activeCategory.photos.length;
    if (total === 0) return;

    const clamped = Math.max(0, Math.min(total - 1, index));
    if (clamped === activeIndex) return;

    syncPhotoChrome(clamped);
    cancelSlideAnimation();

    const targetLeft = clamped * mediaEl.clientWidth;
    const startLeft = mediaEl.scrollLeft;
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (instant || reducedMotion || Math.abs(targetLeft - startLeft) < 1) {
      mediaEl.scrollLeft = targetLeft;
      return;
    }

    const startTime = performance.now();
    mediaEl.dataset.sliding = "true";

    const step = (now: number) => {
      if (!mediaEl) return;
      const progress = Math.min(1, (now - startTime) / SLIDE_DURATION_MS);
      const currentTarget = clamped * mediaEl.clientWidth;
      mediaEl.scrollLeft =
        startLeft + (currentTarget - startLeft) * easeSlide(progress);

      if (progress < 1) {
        animRafId = window.requestAnimationFrame(step);
        return;
      }

      animRafId = 0;
      mediaEl.scrollLeft = currentTarget;
      delete mediaEl.dataset.sliding;
    };

    animRafId = window.requestAnimationFrame(step);
  };

  const openCategory = (slug: string, trigger: HTMLButtonElement) => {
    const category = categories.find((item) => item.slug === slug);
    if (!category || !titleEl || !thumbsEl || !mediaEl) return;

    cancelSlideAnimation();
    activeCategory = category;
    lastTrigger = trigger;
    const token = ++openToken;

    titleEl.title = category.title.toLowerCase();
    titleEl.replaceChildren(
      document.createTextNode(category.title.toLowerCase()),
      Object.assign(document.createElement("span"), {
        className: "period",
        textContent: ".",
      }),
    );

    thumbsEl.replaceChildren();
    mediaEl.replaceChildren();

    category.photos.forEach((photo, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "photo-thumb";
      btn.dataset.photoThumb = String(idx);
      btn.setAttribute("aria-label", `Show ${photo.title}`);

      const thumbOrFullSrc = photo.thumbSrc || photo.src;
      if (thumbOrFullSrc) {
        const img = document.createElement("img");
        img.src = thumbOrFullSrc;
        img.alt = "";
        btn.appendChild(img);
      } else {
        const num = document.createElement("span");
        num.className = "photo-thumb-num";
        num.textContent = String(idx + 1).padStart(2, "0");
        btn.appendChild(num);
      }

      btn.addEventListener("click", () => {
        scrollToPhoto(idx);
      });
      thumbsEl.appendChild(btn);

      const slide = document.createElement("div");
      slide.className = "photo-slide";
      slide.setAttribute("data-photo-backdrop", "");
      mediaEl.appendChild(slide);

      buildStageFrame(photo).then((frame) => {
        if (token !== openToken) return;
        slide.replaceChildren(frame);
        if (photo.src) {
          requestAnimationFrame(syncWatermarkFit);
        }
      });
    });

    mediaEl.scrollLeft = 0;
    syncPhotoChrome(0);
    preloadCategory(category);
    dialog.showModal();
    requestAnimationFrame(() => {
      mediaEl.scrollLeft = 0;
      updateThumbFades();
    });
    if (document.documentElement.dataset.input === "pointer") {
      dialog.focus({ preventScroll: true });
    } else {
      closeBtn?.focus({ preventScroll: true });
    }
  };

  document
    .querySelectorAll<HTMLButtonElement>("[data-photo-category]")
    .forEach((btn) => {
      const warm = () => {
        const slug = btn.dataset.photoCategory;
        const category = slug
          ? categories.find((item) => item.slug === slug)
          : null;
        if (category) preloadCategory(category);
      };
      btn.addEventListener("pointerenter", warm, { once: true });
      btn.addEventListener("focus", warm, { once: true });
      btn.addEventListener("click", () => {
        const slug = btn.dataset.photoCategory;
        if (slug) openCategory(slug, btn);
      });
    });

  // Quietly warm all category lightbox images in the background once the page finishes loading.
  const startIdlePreload = () => {
    const conn = (
      navigator as Navigator & {
        connection?: { saveData?: boolean; effectiveType?: string };
      }
    ).connection;
    if (
      conn?.saveData ||
      conn?.effectiveType === "2g" ||
      conn?.effectiveType === "slow-2g"
    ) {
      return;
    }

    const queue: SerializedPhoto[] = [];
    for (const category of categories) {
      for (const photo of category.photos) {
        preloadThumb(photo.thumbSrc);
      }
      if (category.photos[0]) queue.push(category.photos[0]);
    }
    for (const category of categories) {
      for (let i = 1; i < category.photos.length; i++) {
        queue.push(category.photos[i]);
      }
    }

    let idx = 0;
    const loadNext = () => {
      while (idx < queue.length) {
        const photo = queue[idx++];
        if (!photo?.src) continue;
        preloadPhoto(photo.src, photo.alt, photo.width, photo.height).then(
          loadNext,
        );
        return;
      }
    };

    const concurrency = 2;
    for (let i = 0; i < concurrency; i++) loadNext();
  };

  const scheduleIdlePreload = () => {
    if ("requestIdleCallback" in window) {
      window.requestIdleCallback(startIdlePreload, { timeout: 2000 });
    } else {
      setTimeout(startIdlePreload, 400);
    }
  };

  if (document.readyState === "complete") {
    scheduleIdlePreload();
  } else {
    window.addEventListener("load", scheduleIdlePreload, { once: true });
  }

  let isClosing = false;
  let swipeSettleTimer = 0;
  let suppressBackdropClick = false;
  let activePointerId: number | null = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragStartTime = 0;
  let dragLastY = 0;
  let dragLastDy = 0;
  let dragOffsetY = 0;
  let dragLock: "vertical" | "horizontal" | null = null;

  const SWIPE_DEADZONE_PX = 8;
  const SWIPE_DISMISS_THRESHOLD_PX = 110;
  const SWIPE_VELOCITY_THRESHOLD = 0.11;

  const resetSwipeStyles = () => {
    if (swipeSettleTimer) {
      window.clearTimeout(swipeSettleTimer);
      swipeSettleTimer = 0;
    }
    delete dialog.dataset.swipeSettling;
    delete dialog.dataset.swipeDismissing;
    if (stageEl) {
      stageEl.style.transform = "";
      stageEl.style.opacity = "";
    }
    if (scrimEl) {
      scrimEl.style.opacity = "";
    }
    for (const el of chromeEls) {
      el.style.opacity = "";
    }
  };

  const dismissFromSwipe = (currentOffsetY: number) => {
    if (!dialog.open || isClosing) return;
    cancelSlideAnimation();
    isClosing = true;
    delete dialog.dataset.swipeSettling;
    dialog.dataset.swipeDismissing = "true";

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let fallbackTimer = 0;

    const onTransitionEnd = (event: TransitionEvent) => {
      if (event.target === scrimEl && event.propertyName === "opacity") {
        finish();
      }
    };

    const finish = () => {
      if (!isClosing) return;
      isClosing = false;
      scrimEl?.removeEventListener("transitionend", onTransitionEnd);
      if (fallbackTimer) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = 0;
      }
      if (dialog.open) dialog.close();
      resetSwipeStyles();
    };

    scrimEl?.addEventListener("transitionend", onTransitionEnd);
    fallbackTimer = window.setTimeout(finish, reducedMotion ? 190 : 260);

    requestAnimationFrame(() => {
      if (stageEl) {
        if (!reducedMotion) {
          const exitY = Math.max(
            currentOffsetY + 120,
            window.innerHeight * 0.35,
          );
          stageEl.style.transform = `translate3d(0, ${exitY}px, 0) scale(0.9)`;
        }
        stageEl.style.opacity = "0";
      }
      if (scrimEl) scrimEl.style.opacity = "0";
      for (const el of chromeEls) el.style.opacity = "0";
    });
  };

  const settleSwipeBack = () => {
    dialog.dataset.swipeSettling = "true";
    requestAnimationFrame(() => {
      if (stageEl) {
        stageEl.style.transform = "translate3d(0, 0, 0) scale(1)";
        stageEl.style.opacity = "";
      }
      if (scrimEl) scrimEl.style.opacity = "1";
      for (const el of chromeEls) el.style.opacity = "";
    });
    swipeSettleTimer = window.setTimeout(() => {
      swipeSettleTimer = 0;
      resetSwipeStyles();
    }, 320);
  };

  stageEl?.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "touch") return;
    if (!dialog.open || isClosing || activePointerId !== null) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest("button")) return;

    if (swipeSettleTimer) {
      window.clearTimeout(swipeSettleTimer);
      swipeSettleTimer = 0;
      delete dialog.dataset.swipeSettling;
    }

    activePointerId = event.pointerId;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragLastY = event.clientY;
    dragLastDy = 0;
    dragStartTime = performance.now();
    dragOffsetY = 0;
    dragLock = null;
  });

  stageEl?.addEventListener("pointermove", (event) => {
    if (event.pointerId !== activePointerId || !stageEl) return;

    const dx = event.clientX - dragStartX;
    const dy = event.clientY - dragStartY;

    if (dragLock === null) {
      if (Math.hypot(dx, dy) < SWIPE_DEADZONE_PX) return;
      if (Math.abs(dy) > Math.abs(dx) * 1.25) {
        dragLock = "vertical";
        cancelSlideAnimation();
        delete dialog.dataset.swipeSettling;
        try {
          stageEl.setPointerCapture(event.pointerId);
        } catch {
          // Ignore if pointer capture is unavailable
        }
      } else {
        dragLock = "horizontal";
        return;
      }
    }

    if (dragLock !== "vertical") return;

    dragLastDy = event.clientY - dragLastY;
    dragLastY = event.clientY;

    dragOffsetY = dy >= 0 ? dy : dy / (1 + Math.abs(dy) / 80);
    const progress = Math.min(1, Math.max(0, dragOffsetY) / 260);
    const scale = 1 - progress * 0.08;

    stageEl.style.transform = `translate3d(0, ${dragOffsetY}px, 0) scale(${scale})`;
    if (scrimEl) {
      scrimEl.style.opacity = String(Math.max(0.15, 1 - progress * 0.85));
    }
    const chromeOpacity = String(Math.max(0, 1 - progress * 1.6));
    for (const el of chromeEls) {
      el.style.opacity = chromeOpacity;
    }
  });

  const finishPointerDrag = (event: PointerEvent) => {
    if (event.pointerId !== activePointerId || !stageEl) return;
    const wasVertical = dragLock === "vertical";
    const offsetY = dragOffsetY;
    const elapsed = Math.max(1, performance.now() - dragStartTime);
    const velocity = offsetY / elapsed;
    const movingDown = dragLastDy >= 0;

    if (stageEl.hasPointerCapture(event.pointerId)) {
      stageEl.releasePointerCapture(event.pointerId);
    }

    activePointerId = null;
    dragLock = null;
    dragOffsetY = 0;

    if (!wasVertical) return;

    suppressBackdropClick = true;
    window.setTimeout(() => {
      suppressBackdropClick = false;
    }, 0);

    const shouldDismiss =
      event.type !== "pointercancel" &&
      offsetY > 0 &&
      (offsetY >= SWIPE_DISMISS_THRESHOLD_PX ||
        (offsetY > 24 && movingDown && velocity > SWIPE_VELOCITY_THRESHOLD));

    if (shouldDismiss) {
      dismissFromSwipe(offsetY);
    } else {
      settleSwipeBack();
    }
  };

  stageEl?.addEventListener("pointerup", finishPointerDrag);
  stageEl?.addEventListener("pointercancel", finishPointerDrag);

  const closeDialog = () => {
    if (!dialog.open || isClosing) return;
    cancelSlideAnimation();
    resetSwipeStyles();
    isClosing = true;
    dialog.dataset.closing = "true";

    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let fallbackTimer = 0;

    const onTransitionEnd = (event: TransitionEvent) => {
      if (event.target === dialog && event.propertyName === "opacity") {
        finish();
      }
    };

    const finish = () => {
      if (!isClosing) return;
      isClosing = false;
      dialog.removeEventListener("transitionend", onTransitionEnd);
      if (fallbackTimer) {
        window.clearTimeout(fallbackTimer);
        fallbackTimer = 0;
      }
      if (dialog.open) dialog.close();
      delete dialog.dataset.closing;
    };

    dialog.addEventListener("transitionend", onTransitionEnd);
    fallbackTimer = window.setTimeout(finish, reducedMotion ? 190 : 280);
  };

  prevBtn?.addEventListener("click", () => scrollToPhoto(activeIndex - 1));
  nextBtn?.addEventListener("click", () => scrollToPhoto(activeIndex + 1));
  closeBtn?.addEventListener("click", closeDialog);

  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    closeDialog();
  });

  dialog.addEventListener(
    "wheel",
    (event) => {
      const target = event.target as HTMLElement | null;
      if (
        (target?.closest("[data-photo-thumbs]") ||
          target?.closest("[data-photo-media]")) &&
        Math.abs(event.deltaX) > Math.abs(event.deltaY)
      ) {
        return;
      }
      if (dialog.scrollHeight > dialog.clientHeight) {
        return;
      }
      event.preventDefault();
    },
    { passive: false },
  );

  dialog.addEventListener(
    "touchmove",
    (event) => {
      if (event.touches.length > 1) return;
      if (dragLock === "vertical") {
        event.preventDefault();
        return;
      }
      const target = event.target as HTMLElement | null;
      if (
        target?.closest("[data-photo-thumbs]") ||
        target?.closest("[data-photo-media]")
      ) {
        return;
      }
      if (dialog.scrollHeight > dialog.clientHeight) return;
      event.preventDefault();
    },
    { passive: false },
  );

  dialog.addEventListener("click", (event) => {
    if (suppressBackdropClick) return;
    const target = event.target as HTMLElement | null;
    if (target === dialog || target?.hasAttribute("data-photo-backdrop")) {
      closeDialog();
    }
  });

  dialog.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      scrollToPhoto(activeIndex - 1, true);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      scrollToPhoto(activeIndex + 1, true);
    }
  });

  mediaEl?.addEventListener("wheel", cancelSlideAnimation, { passive: true });
  mediaEl?.addEventListener("touchstart", cancelSlideAnimation, {
    passive: true,
  });

  let scrollRafId = 0;
  mediaEl?.addEventListener(
    "scroll",
    () => {
      if (animRafId || scrollRafId) return;
      scrollRafId = window.requestAnimationFrame(() => {
        scrollRafId = 0;
        if (animRafId || !mediaEl) return;
        const slideWidth = mediaEl.clientWidth;
        if (slideWidth <= 0) return;
        syncPhotoChrome(Math.round(mediaEl.scrollLeft / slideWidth));
      });
    },
    { passive: true },
  );

  mediaEl?.addEventListener("scrollend", () => {
    if (animRafId || !mediaEl) return;
    const slideWidth = mediaEl.clientWidth;
    if (slideWidth > 0) {
      syncPhotoChrome(Math.round(mediaEl.scrollLeft / slideWidth));
    }
  });

  dialog.addEventListener("close", () => {
    cancelSlideAnimation();
    activePointerId = null;
    dragLock = null;
    dragOffsetY = 0;
    resetSwipeStyles();
    if (document.documentElement.dataset.input === "pointer") {
      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }
    } else {
      lastTrigger?.focus({ preventScroll: true });
    }
  });
}
