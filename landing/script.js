const menuButton = document.querySelector("[data-menu-toggle]");
const nav = document.querySelector("[data-site-nav]");

function normalizeBaseUrl(value) {
  return String(value || "").trim().replace(/\/+$/, "");
}

const appUrl = normalizeBaseUrl(window.ESTOQ_CONFIG?.APP_URL) || `${window.location.origin}/app`;

document.querySelectorAll("[data-app-route]").forEach((link) => {
  const route = String(link.dataset.appRoute || "").replace(/^#?\/?/, "");
  link.href = `${appUrl}/#/${route}`;
});

function closeMenu() {
  nav?.classList.remove("open");
  document.body.classList.remove("menu-open");
  menuButton?.setAttribute("aria-expanded", "false");
}

function toggleMenu() {
  const isOpen = nav?.classList.toggle("open");
  document.body.classList.toggle("menu-open", Boolean(isOpen));
  menuButton?.setAttribute("aria-expanded", String(Boolean(isOpen)));
}

menuButton?.setAttribute("aria-expanded", "false");
menuButton?.addEventListener("click", toggleMenu);

document.querySelectorAll("[data-site-nav] a").forEach((link) => {
  link.addEventListener("click", closeMenu);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") closeMenu();
});

document.addEventListener("click", (event) => {
  if (!nav?.classList.contains("open")) return;
  const target = event.target;
  if (!(target instanceof Node)) return;
  if (nav.contains(target) || menuButton?.contains(target)) return;
  closeMenu();
});

document.querySelectorAll(".faq-list details").forEach((item) => {
  item.addEventListener("toggle", () => {
    if (!item.open) return;
    document.querySelectorAll(".faq-list details").forEach((other) => {
      if (other !== item) other.removeAttribute("open");
    });
  });
});

if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      });
    },
    { rootMargin: "0px 0px -10% 0px", threshold: 0.08 }
  );

  document.querySelectorAll(".reveal").forEach((element) => observer.observe(element));
} else {
  document.querySelectorAll(".reveal").forEach((element) => element.classList.add("visible"));
}
