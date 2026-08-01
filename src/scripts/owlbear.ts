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
  navToggle.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", open ? "true" : "false");
  });
  nav.addEventListener("click", (e) => {
    const t = e.target as HTMLElement;
    if (t.classList.contains("lnk") || t.classList.contains("btn")) {
      nav.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    }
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
