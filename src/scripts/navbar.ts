import { sectionLabels } from "../data/navigation";

export function initNavbar() {
  const media = window.matchMedia("(prefers-color-scheme: dark)");

  function syncThemeButtons() {
    const isDark = document.documentElement.classList.contains("dark");
    document
      .querySelectorAll<HTMLButtonElement>(".js-theme-btn")
      .forEach((btn) => {
        btn.hidden = false;
        btn.setAttribute("aria-pressed", String(isDark));
        btn.setAttribute(
          "title",
          isDark ? "Switch to light mode" : "Switch to dark mode",
        );
      });
  }

  function applyTheme(isDark: boolean) {
    const update = () => {
      (
        window as Window & { applyTheme?: (dark: boolean) => void }
      ).applyTheme?.(isDark);
      syncThemeButtons();
    };
    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (!reduced && typeof document.startViewTransition === "function") {
      document.startViewTransition(update);
    } else {
      update();
    }
  }

  let cachedSections: HTMLElement[] = [];
  let cachedNavLinks: HTMLAnchorElement[] = [];
  let cachedPillLists: HTMLElement[] = [];
  let cachedNavCurrentEls: HTMLElement[] = [];
  let cachedDock: HTMLElement | null = null;
  let cachedTopNav: HTMLElement | null = null;
  let lastHash: string | null = null;
  let lastDockVisible: boolean | null = null;

  let pillReadyRaf = 0;

  function syncNavPills(instant = false) {
    if (instant && pillReadyRaf) {
      cancelAnimationFrame(pillReadyRaf);
      pillReadyRaf = 0;
    }

    const pillsToReady: HTMLElement[] = [];

    for (const list of cachedPillLists) {
      const pill = list.querySelector<HTMLElement>("[data-nav-pill]");
      if (!pill) continue;
      if (list.clientWidth === 0 || list.clientHeight === 0) continue;

      const activeLink = list.querySelector<HTMLAnchorElement>(
        '.nav-link[aria-current="location"]',
      );
      if (!activeLink) {
        delete pill.dataset.visible;
        continue;
      }

      if (instant) {
        delete pill.dataset.ready;
      }

      const listW = list.scrollWidth;
      const listH = list.scrollHeight;
      const left = activeLink.offsetLeft;
      const top = activeLink.offsetTop;
      const right = Math.max(0, listW - (left + activeLink.offsetWidth));
      const bottom = Math.max(0, listH - (top + activeLink.offsetHeight));

      pill.style.width = `${listW}px`;
      pill.style.height = `${listH}px`;
      pill.style.clipPath = `inset(${top}px ${right}px ${bottom}px ${left}px round var(--radius-pill))`;
      pill.dataset.visible = "true";
      list.classList.add("has-sliding-pill");

      if (instant || pill.dataset.ready !== "true") {
        pillsToReady.push(pill);
      }
    }

    if (pillsToReady.length) {
      pillReadyRaf = requestAnimationFrame(() => {
        pillReadyRaf = requestAnimationFrame(() => {
          pillReadyRaf = 0;
          for (const pill of pillsToReady) pill.dataset.ready = "true";
        });
      });
    }
  }

  function currentHash() {
    const line = window.innerHeight / 3;
    let hash = "#home";
    for (const section of cachedSections) {
      if (section.getBoundingClientRect().top <= line) hash = "#" + section.id;
    }
    const atBottom =
      window.innerHeight + window.scrollY >=
      document.documentElement.scrollHeight - 2;
    if (atBottom && cachedSections.length)
      hash = "#" + cachedSections[cachedSections.length - 1].id;
    return hash;
  }

  function setDockVisible(visible: boolean) {
    if (!cachedDock) return;
    if (lastDockVisible === visible) return;
    lastDockVisible = visible;
    cachedDock.classList.toggle("is-visible", visible);
    cachedDock.setAttribute("aria-hidden", String(!visible));
    cachedDock.inert = !visible;
    if (
      !visible &&
      cachedDock.contains(document.activeElement) &&
      document.activeElement instanceof HTMLElement
    ) {
      document.activeElement.blur();
    }
  }

  function syncDockVisibility() {
    if (!cachedDock || !cachedTopNav) return;
    setDockVisible(cachedTopNav.getBoundingClientRect().bottom < -40);
  }

  function syncActiveLink(force = false) {
    const { pathname } = window.location;
    const hash = currentHash();
    if (force || hash !== lastHash) {
      lastHash = hash;
      for (const link of cachedNavLinks) {
        if (link.pathname === pathname && link.hash === hash) {
          link.setAttribute("aria-current", "location");
        } else {
          link.removeAttribute("aria-current");
        }
      }
      const label = sectionLabels[hash] || "Menu";
      for (const el of cachedNavCurrentEls) {
        el.textContent = label;
      }
      syncNavPills(force);
    }
    if (force) syncDockVisibility();
  }

  function setDrawerExpanded(expanded: boolean) {
    document
      .querySelectorAll<HTMLButtonElement>(".js-nav-menu-btn")
      .forEach((btn) => {
        btn.setAttribute("aria-expanded", String(expanded));
      });
  }

  let closeTimer = 0;
  let lastDrawerTrigger: HTMLElement | null = null;

  function isDrawerOpen(drawer: HTMLElement | null): drawer is HTMLElement {
    return Boolean(
      drawer && !drawer.hidden && drawer.dataset.closing !== "true",
    );
  }

  function finishCloseDrawer(drawer: HTMLElement | null) {
    if (!drawer) return;
    window.clearTimeout(closeTimer);
    closeTimer = 0;
    delete drawer.dataset.open;
    delete drawer.dataset.closing;
    drawer.hidden = true;
    setDrawerExpanded(false);
    if (
      document.documentElement.dataset.input === "pointer" &&
      document.activeElement instanceof HTMLElement
    ) {
      document.activeElement.blur();
    }
  }

  function openDrawer(trigger: HTMLElement) {
    const drawer = document.getElementById("nav-drawer");
    if (!drawer) return;
    if (drawer.dataset.closing === "true") {
      finishCloseDrawer(drawer);
    }
    if (!drawer.hidden) return;

    lastDrawerTrigger = trigger || null;
    const isDock = trigger?.classList.contains("nav-dock-menu");
    const anchor = isDock
      ? document.getElementById("nav-dock") || trigger
      : trigger;
    const rect = anchor?.getBoundingClientRect();
    const gap = 8;
    const pad = 16;

    drawer.dataset.placement = isDock ? "above" : "below";
    drawer.style.top = "";
    drawer.style.bottom = "";
    drawer.style.left = "";

    drawer.hidden = false;
    setDrawerExpanded(true);

    if (rect) {
      const menuWidth = drawer.getBoundingClientRect().width;
      const maxLeft = Math.max(pad, window.innerWidth - menuWidth - pad);
      const drawerLeft = isDock
        ? Math.round(
            Math.min(
              maxLeft,
              Math.max(pad, rect.left + rect.width / 2 - menuWidth / 2),
            ),
          )
        : Math.round(Math.min(maxLeft, Math.max(pad, rect.left)));

      drawer.style.left = `${drawerLeft}px`;
      if (isDock) {
        drawer.style.bottom = `${Math.round(window.innerHeight - rect.top + gap)}px`;
        drawer.style.top = "auto";
      } else {
        drawer.style.top = `${Math.round(rect.bottom + gap)}px`;
        drawer.style.bottom = "auto";
      }

      const triggerRect = trigger.getBoundingClientRect();
      const originX = Math.round(
        Math.max(
          12,
          Math.min(
            menuWidth - 12,
            triggerRect.left + triggerRect.width / 2 - drawerLeft,
          ),
        ),
      );
      drawer.style.setProperty("--origin-x", `${originX}px`);
    }

    drawer.dataset.open = "true";

    if (document.documentElement.dataset.input !== "pointer") {
      drawer
        .querySelector<HTMLElement>(".nav-drawer-link")
        ?.focus({ preventScroll: true });
    }
  }

  function closeDrawer(restoreFocus = false) {
    const drawer = document.getElementById("nav-drawer");
    if (!drawer || drawer.hidden || drawer.dataset.closing === "true") return;

    if (
      restoreFocus &&
      document.documentElement.dataset.input !== "pointer" &&
      lastDrawerTrigger instanceof HTMLElement
    ) {
      lastDrawerTrigger.focus({ preventScroll: true });
    }

    delete drawer.dataset.open;
    drawer.dataset.closing = "true";
    setDrawerExpanded(false);
    window.clearTimeout(closeTimer);
    closeTimer = window.setTimeout(() => finishCloseDrawer(drawer), 220);
  }

  function setup() {
    const navRoot = document.getElementById("nav-root");
    if (navRoot) navRoot.classList.add("has-mobile-drawer");

    cachedSections = ["about", "projects", "photography", "stats", "contact"]
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    cachedNavLinks = Array.from(
      document.querySelectorAll<HTMLAnchorElement>(".nav-link"),
    );
    cachedPillLists = Array.from(
      document.querySelectorAll<HTMLElement>("[data-nav-pill-list]"),
    );
    cachedNavCurrentEls = Array.from(
      document.querySelectorAll<HTMLElement>(".js-nav-current"),
    );
    if ("ResizeObserver" in window && cachedPillLists.length) {
      const pillObserver = new ResizeObserver(() => syncNavPills(true));
      for (const list of cachedPillLists) pillObserver.observe(list);
    }
    document.fonts?.ready.then(() => syncNavPills(true));
    cachedDock = document.getElementById("nav-dock");
    cachedTopNav = document.querySelector<HTMLElement>(".nav-top");

    if (cachedTopNav && cachedDock && "IntersectionObserver" in window) {
      const dockObserver = new IntersectionObserver(
        ([entry]) => {
          setDockVisible(
            !entry.isIntersecting && entry.boundingClientRect.bottom < 0,
          );
        },
        { rootMargin: "40px 0px 0px 0px", threshold: 0 },
      );
      dockObserver.observe(cachedTopNav);
    }

    document
      .querySelectorAll<HTMLButtonElement>(".js-nav-menu-btn")
      .forEach((btn) => {
        btn.hidden = false;
        if (btn.dataset.drawerInit) return;
        btn.dataset.drawerInit = "true";
        btn.addEventListener("click", () => {
          const drawer = document.getElementById("nav-drawer");
          if (isDrawerOpen(drawer)) closeDrawer();
          else openDrawer(btn);
        });
        btn.addEventListener("focusout", (e: FocusEvent) => {
          const drawer = document.getElementById("nav-drawer");
          if (!isDrawerOpen(drawer)) return;
          const next = e.relatedTarget;
          if (
            next instanceof Node &&
            (drawer.contains(next) ||
              (next instanceof Element && next.closest(".js-nav-menu-btn")))
          ) {
            return;
          }
          closeDrawer();
        });
      });

    const drawer = document.getElementById("nav-drawer");
    if (drawer && !drawer.dataset.drawerInit) {
      drawer.dataset.drawerInit = "true";
      drawer.addEventListener("transitionend", (e) => {
        if (
          e.target === drawer &&
          e.propertyName === "opacity" &&
          drawer.dataset.closing === "true"
        ) {
          finishCloseDrawer(drawer);
        }
      });
      drawer.addEventListener("focusout", (e: FocusEvent) => {
        if (!isDrawerOpen(drawer)) return;
        const next = e.relatedTarget;
        if (
          next instanceof Node &&
          (drawer.contains(next) ||
            (next instanceof Element && next.closest(".js-nav-menu-btn")))
        ) {
          return;
        }
        closeDrawer();
      });
      drawer.querySelectorAll(".nav-drawer-link").forEach((link) => {
        link.addEventListener("click", () => closeDrawer());
      });
      document.addEventListener("pointerdown", (e) => {
        if (!isDrawerOpen(drawer)) return;
        const target = e.target;
        if (
          target instanceof Node &&
          (drawer.contains(target) ||
            (target instanceof Element && target.closest(".js-nav-menu-btn")))
        ) {
          return;
        }
        closeDrawer();
      });
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && isDrawerOpen(drawer)) {
          e.preventDefault();
          closeDrawer(true);
        }
      });
    }

    syncActiveLink(true);
    syncThemeButtons();

    document
      .querySelectorAll<HTMLButtonElement>(".js-theme-btn")
      .forEach((btn) => {
        if (btn.dataset.initialized) return;
        btn.dataset.initialized = "true";
        btn.addEventListener("click", () => {
          const isDark = !document.documentElement.classList.contains("dark");
          if (isDark === media.matches) localStorage.removeItem("theme");
          else localStorage.setItem("theme", isDark ? "dark" : "light");
          applyTheme(isDark);
        });
      });

    document
      .querySelectorAll<HTMLAnchorElement>('a[href="/#home"]')
      .forEach((link) => {
        if (link.dataset.homeInit) return;
        link.dataset.homeInit = "true";
        link.addEventListener("click", (e) => {
          if (window.location.pathname !== "/") return;
          e.preventDefault();
          const reduced = window.matchMedia(
            "(prefers-reduced-motion: reduce)",
          ).matches;
          window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" });
          if (window.location.hash) {
            history.replaceState(null, "", "/");
            syncActiveLink();
          }
        });
      });
  }

  media.addEventListener("change", (e) => {
    if (!localStorage.getItem("theme")) applyTheme(e.matches);
  });

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", setup, { once: true });
  } else {
    setup();
  }
  window.addEventListener("hashchange", () => syncActiveLink());

  let syncFrame = 0;
  const scheduleSyncActiveLink = () => {
    if (syncFrame) return;
    syncFrame = requestAnimationFrame(() => {
      syncFrame = 0;
      syncActiveLink();
    });
  };
  window.addEventListener(
    "scroll",
    () => {
      const drawer = document.getElementById("nav-drawer");
      if (isDrawerOpen(drawer) && drawer.dataset.placement === "below") {
        closeDrawer();
      }
      scheduleSyncActiveLink();
    },
    { passive: true },
  );
  const mobileDrawerMedia = window.matchMedia("(max-width: 36rem)");
  mobileDrawerMedia.addEventListener("change", (e) => {
    if (!e.matches) closeDrawer();
  });

  window.addEventListener(
    "resize",
    () => {
      scheduleSyncActiveLink();
    },
    { passive: true },
  );
}
