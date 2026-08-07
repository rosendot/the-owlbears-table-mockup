/* The Owlbear's Table — shared interactions across all pages.
   Ported from the design source's owlbear.js. Each block is a no-op on pages
   that don't contain its markup, so this loads once from the layout. */

/* --- Announcement bar dismiss (persisted) --- */
const announce = document.getElementById("announce");
if (announce) {
  const ANN_KEY = "ot-announce-fnm-2026";
  // localStorage throws in some privacy modes — a missing dismissal is
  // harmless, so failing to read or write it should never break the page.
  try {
    if (localStorage.getItem(ANN_KEY) === "dismissed") {
      announce.classList.add("hidden");
    }
  } catch {
    /* ignore */
  }
  announce.querySelector(".ann-close")?.addEventListener("click", () => {
    announce.classList.add("hidden");
    try {
      localStorage.setItem(ANN_KEY, "dismissed");
    } catch {
      /* ignore */
    }
  });
}

/* --- Header scrolled state --- */
const header = document.getElementById("header");
if (header) {
  const onScroll = () => header.classList.toggle("scrolled", window.scrollY > 30);
  onScroll();
  window.addEventListener("scroll", onScroll, { passive: true });
}

/* --- Mobile nav toggle --- */
const navToggle = document.getElementById("navToggle");
const nav = document.getElementById("nav");
if (navToggle && nav) {
  const focusables = () =>
    Array.from(nav.querySelectorAll<HTMLElement>("a[href]")).filter(
      (el) => el.offsetParent !== null,
    );

  const isOpen = () => navToggle.getAttribute("aria-expanded") === "true";

  // The drawer is position:fixed but the header is position:sticky with the
  // announcement bar above it in normal flow, so the header's bottom edge
  // moves as the page scrolls (162px at rest, 64px once the bar has scrolled
  // away, and different again if the bar was dismissed). Publishing that live
  // edge as --drawer-top keeps the panel and its scrim attached to the bar
  // instead of opening 98px too high, on top of the burger.
  const syncDrawerTop = () => {
    const bottom = document.querySelector(".site-header")?.getBoundingClientRect().bottom ?? 0;
    document.documentElement.style.setProperty("--drawer-top", `${Math.max(0, Math.round(bottom))}px`);
  };

  // Scroll lock. `overflow: hidden` on <body> alone is not enough here: the
  // scroll lives on the document, so hiding the overflow reflows the page and
  // *drops* the scroll offset — opening the drawer at scrollY 500 jumped the
  // page to 78 and closing it left the reader somewhere else entirely.
  // Pinning the body at a negative offset holds the position exactly, and it
  // is also the only variant iOS Safari honours.
  let lockedY = 0;
  const lockScroll = () => {
    document.body.style.position = "fixed";
    document.body.style.top = `-${lockedY}px`;
    document.body.style.left = "0";
    document.body.style.right = "0";
    document.body.style.overflow = "hidden";
  };
  const unlockScroll = () => {
    document.body.style.position = "";
    document.body.style.top = "";
    document.body.style.left = "";
    document.body.style.right = "";
    document.body.style.overflow = "";
    // behavior: "instant" is required. `html { scroll-behavior: smooth }`
    // otherwise turns this restore into an animated scroll from 0 — the
    // reader watches the whole page fly past on the way back to where they
    // already were. Smooth is for anchor jumps, not for putting someone back
    // where they started.
    window.scrollTo({ top: lockedY, left: 0, behavior: "instant" });
  };

  const openNav = () => {
    // Read the scroll offset and the header's edge BEFORE touching the DOM.
    // Adding .open makes the nav position:fixed, which pulls it out of flow
    // and reflows the document; near a sticky header that reflow fires a
    // scroll event that resets scrollY to 0. Reading afterwards recorded 78
    // instead of 500, and closing the drawer dumped the reader 400px up the
    // page.
    lockedY = window.scrollY;
    syncDrawerTop();

    nav.classList.add("open");
    navToggle.setAttribute("aria-expanded", "true");
    navToggle.setAttribute("aria-label", "Close menu");
    lockScroll();
    // preventScroll: focusing the first link inside the fixed panel otherwise
    // nudges the pinned body, so closing the drawer restored 886 instead of
    // the 900 it was opened at.
    focusables()[0]?.focus({ preventScroll: true });
    document.addEventListener("keydown", onKeydown);
  };

  const closeNav = (restoreFocus = true) => {
    nav.classList.remove("open");
    navToggle.setAttribute("aria-expanded", "false");
    navToggle.setAttribute("aria-label", "Open menu");
    unlockScroll();
    document.removeEventListener("keydown", onKeydown);
    if (restoreFocus) navToggle.focus({ preventScroll: true });
  };

  function onKeydown(e: KeyboardEvent) {
    if (e.key === "Escape") {
      e.preventDefault();
      closeNav();
      return;
    }
    // Trap Tab inside the drawer. Untrapped, the first Tab leaves the menu and
    // lands on the hero buttons underneath it — a keyboard user driving
    // content they cannot see. The burger is in the cycle so Tab reaches the
    // control that closes the panel.
    if (e.key === "Tab") {
      const items = [...focusables(), navToggle!];
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
  }

  navToggle.addEventListener("click", () => (isOpen() ? closeNav() : openNav()));

  // Close on link tap. Every link is a real navigation, so don't steal focus
  // back to the burger on the way out.
  nav.addEventListener("click", (e) => {
    const t = e.target as HTMLElement;
    if (t.closest(".lnk") || t.closest(".btn")) closeNav(false);
  });

  // Close when the page behind the scrim is tapped — the gesture people reach
  // for before hunting for an X.
  document.addEventListener("click", (e) => {
    if (!isOpen()) return;
    const t = e.target as Node;
    if (nav.contains(t) || navToggle.contains(t)) return;
    closeNav();
  });

  // Reset if the viewport grows past the drawer breakpoint while it's open, or
  // body stays locked with no visible menu to unlock it.
  window.matchMedia("(min-width: 981px)").addEventListener("change", (e) => {
    if (e.matches && isOpen()) closeNav(false);
  });

  // Rotating the phone re-wraps the announcement bar, which moves the header's
  // bottom edge under an already-open drawer.
  window.addEventListener("resize", () => {
    if (isOpen()) syncDrawerTop();
  });
}

/* --- Testimonial slider (single, crossfade, auto-advance) --- */
const slider = document.querySelector<HTMLElement>("[data-slider]");
if (slider) {
  const slides = Array.from(slider.querySelectorAll<HTMLElement>(".t-slide"));
  const dots = Array.from(slider.querySelectorAll<HTMLElement>(".t-dot"));
  let idx = 0;
  let timer: ReturnType<typeof setInterval> | null = null;

  const show = (n: number) => {
    idx = (n + slides.length) % slides.length;
    slides.forEach((s, i) => s.classList.toggle("active", i === idx));
    dots.forEach((d, i) => d.classList.toggle("active", i === idx));
  };
  const stop = () => {
    if (timer) clearInterval(timer);
  };
  const start = () => {
    stop();
    timer = setInterval(() => show(idx + 1), 6000);
  };

  dots.forEach((d, i) =>
    d.addEventListener("click", () => {
      show(i);
      start();
    }),
  );
  slider.addEventListener("mouseenter", stop);
  slider.addEventListener("mouseleave", start);
  show(0);
  // Auto-advance is decorative motion — leave it off for anyone who's asked
  // to reduce it. The dots still work.
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) start();
}

/* --- Shop menu filter tabs --- */
const menuTabs = document.querySelector<HTMLElement>("[data-menu-tabs]");
if (menuTabs) {
  const tabBtns = Array.from(menuTabs.querySelectorAll<HTMLElement>(".menu-tab"));
  const items = Array.from(document.querySelectorAll<HTMLElement>(".m-card[data-cat]"));
  tabBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const cat = btn.dataset.filter;
      tabBtns.forEach((b) => b.classList.toggle("active", b === btn));
      items.forEach((it) => {
        const match = cat === "all" || it.dataset.cat === cat;
        it.classList.toggle("hide", !match);
      });
    });
  });
}

/* --- FAQ tabbed panels --- */
const faqTabsWrap = document.querySelector<HTMLElement>("[data-faq-tabs]");
if (faqTabsWrap) {
  const fTabs = Array.from(faqTabsWrap.querySelectorAll<HTMLElement>(".faq-tab"));
  const fPanels = Array.from(document.querySelectorAll<HTMLElement>(".faq-panel"));
  fTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const target = tab.dataset.tab;
      fTabs.forEach((t) => t.classList.toggle("active", t === tab));
      fPanels.forEach((p) => p.classList.toggle("active", p.dataset.panel === target));
    });
  });
}

/* --- Lightbox gallery ---
   The overlay mirrors whichever tile was tapped: same photo, full size, with
   the long caption underneath. */
const lightbox = document.getElementById("lightbox");
if (lightbox) {
  const galItems = Array.from(document.querySelectorAll<HTMLElement>(".gal-item"));
  const lbView = lightbox.querySelector<HTMLElement>("#lbView");
  const lbImg = lightbox.querySelector<HTMLImageElement>("#lbImg");
  const lbCap = lightbox.querySelector<HTMLElement>(".lb-cap");
  let current = 0;

  const openAt = (n: number) => {
    current = (n + galItems.length) % galItems.length;
    const cap = galItems[current].dataset.cap ?? "";
    const tile = galItems[current];
    if (lbCap) lbCap.textContent = cap;
    if (lbImg) {
      lbImg.src = tile.dataset.src ?? "";
      lbImg.alt = tile.dataset.alt ?? "";
    }
    // Tiles are 1:1 or 2:1 — match the frame so neither shape is letterboxed.
    if (lbView && tile.dataset.ratio) lbView.style.aspectRatio = tile.dataset.ratio;
    lightbox.classList.add("open");
    document.body.style.overflow = "hidden";
  };
  const close = () => {
    lightbox.classList.remove("open");
    document.body.style.overflow = "";
  };

  galItems.forEach((it, i) => it.addEventListener("click", () => openAt(i)));
  lightbox.querySelector(".lb-close")?.addEventListener("click", close);
  lightbox.querySelector(".lb-prev")?.addEventListener("click", () => openAt(current - 1));
  lightbox.querySelector(".lb-next")?.addEventListener("click", () => openAt(current + 1));
  lightbox.addEventListener("click", (e) => {
    if (e.target === lightbox) close();
  });
  document.addEventListener("keydown", (e) => {
    if (!lightbox.classList.contains("open")) return;
    if (e.key === "Escape") close();
    else if (e.key === "ArrowLeft") openAt(current - 1);
    else if (e.key === "ArrowRight") openAt(current + 1);
  });
}

/* --- Prevent dead-link jumps on visual-only forms --- */
document.querySelectorAll<HTMLFormElement>("form[data-visual]").forEach((f) => {
  f.addEventListener("submit", (e) => e.preventDefault());
});
