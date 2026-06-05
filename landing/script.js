const menuButton = document.querySelector(".menu-button");
const navLinks = document.querySelector("[data-nav-links]");
const menuOverlay = document.querySelector("[data-menu-overlay]");
const siteHeader = document.querySelector(".site-header");
const navItems = document.querySelectorAll(".nav-links a[href^='#']");
const sections = [...navItems]
  .map((item) => document.querySelector(item.getAttribute("href")))
  .filter(Boolean);

const closeMenu = () => {
  document.body.classList.remove("menu-open");
  navLinks?.classList.remove("is-open");
  menuButton?.classList.remove("is-open");
  menuOverlay?.classList.remove("is-open");
  menuButton?.setAttribute("aria-expanded", "false");
};

const openMenu = () => {
  document.body.classList.add("menu-open");
  navLinks?.classList.add("is-open");
  menuButton?.classList.add("is-open");
  menuOverlay?.classList.add("is-open");
  menuButton?.setAttribute("aria-expanded", "true");
};

const setScrolledHeader = () => {
  siteHeader?.classList.toggle("is-scrolled", window.scrollY > 12);
};

const setActiveLink = () => {
  let currentId = sections[0]?.id;

  sections.forEach((section) => {
    const top = section.getBoundingClientRect().top;

    if (top <= 130) {
      currentId = section.id;
    }
  });

  navItems.forEach((item) => {
    item.classList.toggle("is-active", item.getAttribute("href") === `#${currentId}`);
  });
};

if (menuButton && navLinks) {
  menuButton.addEventListener("click", () => {
    const isOpen = navLinks.classList.contains("is-open");
    isOpen ? closeMenu() : openMenu();
  });

  navLinks.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", closeMenu);
  });
}

menuOverlay?.addEventListener("click", closeMenu);

document.querySelectorAll(".faq-item button").forEach((button) => {
  button.addEventListener("click", () => {
    const item = button.closest(".faq-item");
    const isOpen = item?.classList.contains("is-open");

    document.querySelectorAll(".faq-item").forEach((faqItem) => {
      faqItem.classList.remove("is-open");
      faqItem.querySelector("button")?.setAttribute("aria-expanded", "false");
    });

    if (!isOpen && item) {
      item.classList.add("is-open");
      button.setAttribute("aria-expanded", "true");
    }
  });
});

const revealItems = document.querySelectorAll(".reveal");

if ("IntersectionObserver" in window) {
  const revealObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          revealObserver.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.14 }
  );

  revealItems.forEach((item) => revealObserver.observe(item));
} else {
  revealItems.forEach((item) => item.classList.add("is-visible"));
}

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeMenu();
  }
});

window.addEventListener("scroll", () => {
  setScrolledHeader();
  setActiveLink();
});

setScrolledHeader();
setActiveLink();
