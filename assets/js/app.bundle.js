/* Controle Facil bundled app. Generated from assets/js modules. */
(() => {
"use strict";

/* assets/js/data.js */
const routes = [
  { path: "/dashboard", label: "Início", icon: "home" },
  { path: "/products", label: "Produtos", icon: "box" },
  { path: "/sale", label: "Venda", icon: "cart" },
  { path: "/inventory", label: "Estoque", icon: "swap" },
  { path: "/cash", label: "Caixa", icon: "cash" },
  { path: "/reports", label: "Relatorios", icon: "chart" },
  { path: "/suppliers", label: "Fornecedores", icon: "users" },
  { path: "/customers", label: "Clientes", icon: "users" },
  { path: "/settings", label: "Ajustes", icon: "settings" },
];

const seedData = {
  users: [
    {
      id: "usr_demo",
      name: "Ana Souza",
      email: "demo@controlefacil.com",
      password: "123456",
      companyId: "cmp_demo",
      company: "Mercadinho Boa Safra",
      role: "owner",
      active: true,
    },
  ],
  session: null,
  settings: {
    companyName: "Mercadinho Boa Safra",
    ownerName: "Ana Souza",
    lowStockDefault: 8,
    currency: "BRL",
    theme: "light",
    hideValues: false,
    pixKey: "pix@controlefacil.com",
    cancellationPassword: "1234",
    companyId: "cmp_demo",
    plan: "professional",
  },
  teamInvites: [],
  products: [
    {
      id: "prd_1",
      name: "Racao Premium 20kg",
      category: "Agro",
      price: 129.9,
      cost: 92.5,
      stock: 7,
      minStock: 8,
      barcode: "7891000100011",
      sku: "AGR-001",
      unit: "un",
      active: true,
      ncm: "",
      cfop: "",
    },
    {
      id: "prd_2",
      name: "Arroz Tipo 1 5kg",
      category: "Mercado",
      price: 28.5,
      cost: 21.2,
      stock: 34,
      minStock: 10,
      barcode: "7891000200022",
      sku: "MER-002",
      unit: "un",
      active: true,
      ncm: "",
      cfop: "",
    },
    {
      id: "prd_3",
      name: "Fertilizante NPK 10kg",
      category: "Agro",
      price: 86.0,
      cost: 61.0,
      stock: 4,
      minStock: 6,
      barcode: "7891000300033",
      sku: "AGR-003",
      unit: "un",
      active: true,
      ncm: "",
      cfop: "",
    },
    {
      id: "prd_4",
      name: "Cafe Torrado 500g",
      category: "Mercearia",
      price: 18.9,
      cost: 12.4,
      stock: 22,
      minStock: 9,
      barcode: "7891000400044",
      sku: "MER-004",
      unit: "un",
      active: true,
      ncm: "",
      cfop: "",
    },
  ],
  customers: [
    {
      id: "cus_1",
      name: "Joao Pereira",
      phone: "(11) 98888-1000",
      documentType: "cpf",
      document: "123.456.789-00",
      city: "Campinas",
      notes: "Compra para sitio aos sabados.",
    },
    {
      id: "cus_2",
      name: "Distribuidora Lima",
      phone: "(19) 3333-2000",
      documentType: "cnpj",
      document: "12.345.678/0001-90",
      city: "Piracicaba",
      notes: "Cliente recorrente no atacado.",
    },
  ],
  suppliers: [
    {
      id: "sup_1",
      name: "Agro Distribuidora Verde",
      phone: "(19) 3444-1000",
      document: "22.222.222/0001-22",
      contact: "Marcos",
      notes: "Fornecedor de agro e racao.",
    },
  ],
  purchases: [],
  auditLogs: [],
  cashClosings: [],
  accountsReceivable: [],
  sales: [
    {
      id: "sal_1",
      date: new Date().toISOString(),
      customerId: "cus_1",
      items: [{ productId: "prd_2", qty: 2, price: 28.5 }],
      payment: "Pix",
      status: "paid",
      total: 57,
    },
    {
      id: "sal_2",
      date: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
      customerId: "walkin",
      items: [{ productId: "prd_4", qty: 3, price: 18.9 }],
      payment: "Dinheiro",
      status: "paid",
      total: 56.7,
    },
  ],
  stockMovements: [
    {
      id: "mov_1",
      date: new Date().toISOString(),
      productId: "prd_1",
      type: "saida",
      qty: 3,
      reason: "Venda balcão",
    },
    {
      id: "mov_2",
      date: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(),
      productId: "prd_3",
      type: "entrada",
      qty: 8,
      reason: "Reposição fornecedor",
    },
  ],
  cashMovements: [
    {
      id: "cash_1",
      date: new Date().toISOString(),
      type: "entrada",
      description: "Venda Pix",
      amount: 57,
      payment: "Pix",
    },
    {
      id: "cash_2",
      date: new Date().toISOString(),
      type: "entrada",
      description: "Venda dinheiro",
      amount: 56.7,
      payment: "Dinheiro",
    },
    {
      id: "cash_3",
      date: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
      type: "saida",
      description: "Frete fornecedor",
      amount: 35,
      payment: "Dinheiro",
    },
  ],
};


/* assets/js/store.js */

const KEY = "controle_facil_state";

const clone = (value) => JSON.parse(JSON.stringify(value));

function migrateState(state) {
  state.settings = {
    ...seedData.settings,
    ...(state.settings || {}),
  };
  state.settings.companyId = state.settings.companyId || "cmp_local";
  state.settings.plan = state.settings.plan || "professional";

  state.customers = (state.customers || []).map((customer) => ({
    ...customer,
    documentType: customer.documentType || (customer.document ? "cpf" : "nao_informado"),
    document: customer.document || "",
  }));

  state.products = state.products || [];
  state.products = state.products.map((product) => ({
    ...product,
    sku: product.sku || "",
    unit: product.unit || "un",
    active: product.active !== false,
    ncm: product.ncm || "",
    cfop: product.cfop || "",
  }));
  state.sales = state.sales || [];
  state.sales = state.sales.map((sale) => ({
    ...sale,
    status: sale.status || "paid",
  }));
  state.stockMovements = state.stockMovements || [];
  state.cashMovements = state.cashMovements || [];
  state.suppliers = state.suppliers || [];
  state.purchases = state.purchases || [];
  state.auditLogs = state.auditLogs || [];
  state.cashClosings = state.cashClosings || [];
  state.accountsReceivable = state.accountsReceivable || [];
  state.users = (state.users || seedData.users).map((user) => ({
    ...user,
    companyId: user.companyId || state.settings.companyId,
    role: user.role === "operator" ? "cashier" : user.role || "owner",
    active: user.active !== false,
  }));
  state.teamInvites = state.teamInvites || [];
  return state;
}

const createId = (prefix) =>
  `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;

function loadState() {
  const saved = localStorage.getItem(KEY);
  if (!saved) {
    const state = migrateState(clone(seedData));
    localStorage.setItem(KEY, JSON.stringify(state));
    return state;
  }

  try {
    const state = migrateState(JSON.parse(saved));
    localStorage.setItem(KEY, JSON.stringify(state));
    return state;
  } catch {
    const state = migrateState(clone(seedData));
    localStorage.setItem(KEY, JSON.stringify(state));
    return state;
  }
}

function saveState(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

function updateState(mutator) {
  const state = loadState();
  mutator(state);
  saveState(state);
  window.dispatchEvent(new CustomEvent("state:changed"));
  return state;
}

function resetState() {
  localStorage.setItem(KEY, JSON.stringify(migrateState(clone(seedData))));
  window.dispatchEvent(new CustomEvent("state:changed"));
  return migrateState(clone(seedData));
}

function exportState() {
  const blob = new Blob([JSON.stringify(loadState(), null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "controle-facil-backup.json";
  link.click();
  URL.revokeObjectURL(url);
}


/* assets/js/utils.js */
function currentSettings() {
  try {
    return JSON.parse(localStorage.getItem("controle_facil_state") || "{}").settings || {};
  } catch {
    return {};
  }
}

function currentCurrency() {
  return currentSettings().currency || "BRL";
}

const money = (value, currency = currentCurrency()) =>
  new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency,
  }).format(Number(value || 0));

const hiddenMoney = () => "••••••";

function displayMoney(value, hidden = false) {
  return hidden ? hiddenMoney() : money(value);
}

function parseMoneyInput(value) {
  const raw = String(value || "").trim();
  if (!raw) return 0;
  const clean = raw.replace(/[^\d,.-]/g, "");
  const hasComma = clean.includes(",");
  const dotDecimal = !hasComma && /\.\d{1,2}$/.test(clean);
  const normalized = hasComma
    ? clean.replace(/\./g, "").replace(",", ".")
    : dotDecimal
      ? clean
      : clean.replace(/\./g, "");
  return Number(normalized || 0);
}

function moneyInputValue(value) {
  return money(value).replace(/\s/g, " ");
}

const shortDate = (value) =>
  new Intl.DateTimeFormat("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));

const todayKey = () => new Date().toISOString().slice(0, 10);

const isToday = (value) => new Date(value).toISOString().slice(0, 10) === todayKey();

function inPeriod(value, period) {
  const date = new Date(value);
  const now = new Date();
  if (period === "day") return date.toISOString().slice(0, 10) === now.toISOString().slice(0, 10);
  if (period === "month") return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth();
  if (period === "year") return date.getFullYear() === now.getFullYear();
  if (period === "week") {
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    start.setDate(now.getDate() - now.getDay());
    const end = new Date(start);
    end.setDate(start.getDate() + 7);
    return date >= start && date < end;
  }
  return true;
}

function applyTheme(theme = currentSettings().theme || "light") {
  document.documentElement.dataset.theme = theme;
}

const normalize = (value) =>
  String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const byDateDesc = (a, b) => new Date(b.date) - new Date(a.date);

const planRules = {
  starter: {
    label: "Inicial",
    price: 59,
    tagline: "Para sair da planilha",
    maxUsers: 1,
    maxProducts: 300,
    features: {
      reports: false,
      suppliers: false,
      receivables: false,
      team: false,
      importExport: false,
      advancedCash: false,
    },
  },
  professional: {
    label: "Profissional",
    price: 99,
    tagline: "Mais vendido",
    maxUsers: 3,
    maxProducts: 3000,
    features: {
      reports: true,
      suppliers: true,
      receivables: true,
      team: true,
      importExport: true,
      advancedCash: true,
    },
  },
  premium: {
    label: "Premium",
    price: 159,
    tagline: "Para crescer com controle",
    maxUsers: 10,
    maxProducts: 10000,
    features: {
      reports: true,
      suppliers: true,
      receivables: true,
      team: true,
      importExport: true,
      advancedCash: true,
      audit: true,
      prioritySupport: true,
    },
  },
};

function currentPlan(stateOrSettings = currentSettings()) {
  const source = stateOrSettings || currentSettings();
  const settings = source.settings || source;
  return planRules[settings.plan] ? settings.plan : "professional";
}

function planLabel(plan) {
  return planRules[plan]?.label || planRules.professional.label;
}

function planPrice(plan) {
  return planRules[plan]?.price || planRules.professional.price;
}

function hasPlanFeature(stateOrSettings, feature) {
  return Boolean(planRules[currentPlan(stateOrSettings)]?.features?.[feature]);
}

function planLimit(stateOrSettings, limit) {
  return planRules[currentPlan(stateOrSettings)]?.[limit] || 0;
}

function planUpgradeMessage(featureLabel) {
  return `${featureLabel} esta disponivel no Plano Profissional.`;
}

function roleLabel(role) {
  return { owner: "Dono", manager: "Gerente", cashier: "Caixa", operator: "Caixa" }[role] || "Usuario";
}

function canAccess(role, path) {
  const permissions = {
    owner: ["/dashboard", "/products", "/sale", "/inventory", "/cash", "/reports", "/suppliers", "/customers", "/settings"],
    manager: ["/dashboard", "/products", "/sale", "/inventory", "/cash", "/reports", "/suppliers", "/customers"],
    cashier: ["/dashboard", "/products", "/sale", "/customers"],
    operator: ["/dashboard", "/products", "/sale", "/customers"],
  };
  return (permissions[role] || permissions.cashier).includes(path);
}

function canManageTeam(user) {
  return user?.role === "owner";
}

function addAudit(state, action, detail, tone = "info") {
  const user = state.users?.find((item) => item.id === state.session);
  state.auditLogs = state.auditLogs || [];
  state.auditLogs.unshift({
    id: `aud_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
    date: new Date().toISOString(),
    userId: user?.id || "local",
    userName: user?.name || "Usuario local",
    role: user?.role || "owner",
    action,
    detail,
    tone,
  });
}

function toast(message, tone = "success") {
  const existing = document.querySelector(".toast");
  if (existing) existing.remove();

  const el = document.createElement("div");
  el.className = `toast ${tone}`;
  el.textContent = message;
  document.body.appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));
  setTimeout(() => {
    el.classList.remove("show");
    setTimeout(() => el.remove(), 250);
  }, 2600);
}

function formData(form) {
  return Object.fromEntries(new FormData(form).entries());
}

function productName(state, productId) {
  return state.products.find((product) => product.id === productId)?.name || "Produto removido";
}

function customerName(state, customerId) {
  if (!customerId || customerId === "walkin") return "Cliente avulso";
  return state.customers.find((customer) => customer.id === customerId)?.name || "Cliente removido";
}


/* assets/js/icons.js */
const paths = {
  home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  box: '<path d="m21 8-9-5-9 5 9 5 9-5Z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/>',
  cart: '<path d="M6 6h15l-2 8H8L6 3H3"/><circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/>',
  swap: '<path d="M7 7h11l-3-3"/><path d="M17 17H6l3 3"/><path d="M18 7l-3 3"/><path d="M6 17l3-3"/>',
  cash: '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 9v.01M18 15v.01"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.8 1.8 0 0 0 .36 2l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.8 1.8 0 0 0-2-.36 1.8 1.8 0 0 0-1 1.63V21a2 2 0 0 1-4 0v-.09a1.8 1.8 0 0 0-1-1.63 1.8 1.8 0 0 0-2 .36l-.06.06a2 2 0 1 1-2.83-2.83L4.1 16.8a1.8 1.8 0 0 0 .36-2 1.8 1.8 0 0 0-1.63-1H3a2 2 0 0 1 0-4h.09a1.8 1.8 0 0 0 1.63-1 1.8 1.8 0 0 0-.36-2l-.06-.06A2 2 0 1 1 7.13 3.9l.06.06a1.8 1.8 0 0 0 2 .36H9.2A1.8 1.8 0 0 0 10 2.7V3a2 2 0 0 1 4 0v-.3a1.8 1.8 0 0 0 1 1.63 1.8 1.8 0 0 0 2-.36l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.8 1.8 0 0 0-.36 2V9a1.8 1.8 0 0 0 1.63 1H21a2 2 0 0 1 0 4h-.09a1.8 1.8 0 0 0-1.51 1Z"/>',
  scan: '<path d="M4 7V5a1 1 0 0 1 1-1h2"/><path d="M17 4h2a1 1 0 0 1 1 1v2"/><path d="M20 17v2a1 1 0 0 1-1 1h-2"/><path d="M7 20H5a1 1 0 0 1-1-1v-2"/><path d="M7 12h10"/><path d="M8 9v6M12 9v6M16 9v6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  logout: '<path d="M10 17l5-5-5-5"/><path d="M15 12H3"/><path d="M21 3v18"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/>',
  chart: '<path d="M4 19V5"/><path d="M4 19h16"/><path d="M8 15v-4M12 15V8M16 15v-7"/>',
};

function icon(name, size = 20) {
  return `<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${paths[name] || paths.home}</svg>`;
}


/* assets/js/auth.js */

function currentUser() {
  const state = loadState();
  return state.users.find((user) => user.id === state.session && user.active !== false) || null;
}

function login(email, password) {
  const state = loadState();
  const user = state.users.find(
    (item) => item.active !== false && item.email.toLowerCase() === email.toLowerCase() && item.password === password
  );

  if (!user) return false;
  updateState((draft) => {
    draft.session = user.id;
  });
  return true;
}

function register(payload) {
  const state = loadState();
  const exists = state.users.some((user) => user.email.toLowerCase() === payload.email.toLowerCase());
  if (exists) return { ok: false, message: "Este e-mail ja esta cadastrado." };

  if (!payload.company?.trim()) {
    return { ok: false, message: "Informe o nome da empresa." };
  }

  const user = {
    id: createId("usr"),
    name: payload.name,
    email: payload.email,
    password: payload.password,
    companyId: state.settings.companyId || createId("cmp"),
    company: payload.company,
    role: "owner",
    active: true,
  };

  updateState((draft) => {
    draft.users.push(user);
    draft.session = user.id;
    draft.settings.companyId = user.companyId;
    draft.settings.companyName = payload.company;
    draft.settings.ownerName = payload.name;
  });

  return { ok: true };
}

function logout() {
  updateState((draft) => {
    draft.session = null;
  });
}


/* assets/js/scanner.js */

let stream;
let frameId;
let activeCallback;

function supportedFormats() {
  return [
    "aztec",
    "code_128",
    "code_39",
    "code_93",
    "codabar",
    "data_matrix",
    "ean_13",
    "ean_8",
    "itf",
    "pdf417",
    "qr_code",
    "upc_a",
    "upc_e",
  ];
}

function closeScanner() {
  cancelAnimationFrame(frameId);
  frameId = null;
  if (stream) {
    stream.getTracks().forEach((track) => track.stop());
    stream = null;
  }
  document.querySelector(".scanner-modal")?.remove();
}

async function detectLoop(video, detector) {
  if (!stream) return;

  try {
    const codes = await detector.detect(video);
    if (codes.length) {
      const value = codes[0].rawValue;
      closeScanner();
      activeCallback?.(value);
      return;
    }
  } catch {
    closeScanner();
    toast("Não foi possível ler a câmera. Digite o código manualmente.", "warning");
  }

  frameId = requestAnimationFrame(() => detectLoop(video, detector));
}

async function openScanner(onDetect) {
  activeCallback = onDetect;
  closeScanner();

  const modal = document.createElement("div");
  modal.className = "scanner-modal";
  modal.innerHTML = `
    <div class="scanner-panel">
      <div class="scanner-head">
        <div>
          <span class="eyebrow">Leitor inteligente</span>
          <h2>Escanear produto</h2>
        </div>
        <button class="icon-button" data-close title="Fechar">${icon("logout", 18)}</button>
      </div>
      <div class="camera-shell">
        <video playsinline muted></video>
        <div class="scan-frame"></div>
      </div>
      <p class="muted scanner-message">Aponte a câmera para um código de barras ou QR Code.</p>
      <form class="manual-code-form">
        <input name="code" inputmode="numeric" placeholder="Código manual" />
        <button class="button primary" type="submit">${icon("scan", 18)} Usar código</button>
      </form>
    </div>
  `;

  document.body.appendChild(modal);
  modal.querySelector("[data-close]").addEventListener("click", closeScanner);
  modal.querySelector(".manual-code-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get("code")?.trim();
    if (!code) return;
    closeScanner();
    activeCallback?.(code);
  });

  const video = modal.querySelector("video");

  if (!("BarcodeDetector" in window) || !navigator.mediaDevices?.getUserMedia) {
    modal.querySelector(".scanner-message").textContent =
      "Este navegador não liberou leitura automática. Use o campo manual abaixo.";
    return;
  }

  try {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "environment" },
      audio: false,
    });
    video.srcObject = stream;
    await video.play();
    const detector = new BarcodeDetector({ formats: supportedFormats() });
    detectLoop(video, detector);
  } catch {
    modal.querySelector(".scanner-message").textContent =
      "Permita o acesso à câmera ou informe o código manualmente.";
  }
}


/* assets/js/views/authViews.js */

function authCard(mode) {
  const isLogin = mode === "/login";
  return `
    <section class="auth-page">
      <div class="auth-visual">
        <div class="brand large brand-lockup">
          <img class="brand-logo brand-wordmark" src="./assets/img/estoq-logo.svg" alt="ESTOQ - Estoque simples. Gestao inteligente." />
        </div>
        <div class="phone-preview">
          <div class="preview-top"></div>
          <div class="preview-card green"></div>
          <div class="preview-grid">
            <span></span><span></span><span></span><span></span>
          </div>
          <div class="preview-list">
            <span></span><span></span><span></span>
          </div>
        </div>
      </div>
      <div class="auth-card">
        <span class="eyebrow">${isLogin ? "Bem-vindo de volta" : "Comece hoje"}</span>
        <h1>${isLogin ? "Entrar na sua conta" : "Criar conta gratis"}</h1>
        <p class="muted">
          ${isLogin ? "Use demo@controlefacil.com e senha 123456 para testar." : "Crie a conta principal da empresa. Depois, cadastre seus funcionarios nos ajustes."}
        </p>
        <form id="auth-form" class="form-stack">
          ${
            isLogin
              ? ""
              : `
                <label>Nome
                  <input name="name" required placeholder="Seu nome" />
                </label>
                <label>Empresa
                  <input name="company" required placeholder="Nome da loja" />
                </label>
              `
          }
          <label>E-mail
            <input name="email" type="email" required value="${isLogin ? "demo@controlefacil.com" : ""}" placeholder="voce@loja.com" />
          </label>
          <label>Senha
            <input name="password" type="password" required minlength="6" value="${isLogin ? "123456" : ""}" placeholder="Minimo 6 caracteres" />
          </label>
          <button class="button primary wide" type="submit">${isLogin ? "Entrar" : "Criar conta"}</button>
        </form>
        <button class="text-button" data-auth-switch>
          ${isLogin ? "Ainda nao tenho conta" : "Ja tenho conta"}
        </button>
      </div>
    </section>
  `;
}

function renderAuth(path) {
  queueMicrotask(() => {
    const form = document.getElementById("auth-form");
    const switcher = document.querySelector("[data-auth-switch]");

    form?.addEventListener("submit", (event) => {
      event.preventDefault();
      const data = formData(form);

      if (path === "/login") {
        if (!login(data.email, data.password)) {
          toast("E-mail ou senha invalidos.", "danger");
          return;
        }
      } else {
        const result = register(data);
        if (!result.ok) {
          toast(result.message, "danger");
          return;
        }
      }

      navigate("/dashboard");
    });

    switcher?.addEventListener("click", () => navigate(path === "/login" ? "/register" : "/login"));
  });

  return authCard(path);
}


/* assets/js/views/dashboardView.js */

const dashboardMessages = [
  "Biblica: Entregue seus planos ao Senhor e avance com sabedoria hoje.",
  "Motivacional: Pequenas vendas bem registradas constroem uma empresa forte.",
  "Financeira: Lucro bom nasce de estoque certo, caixa claro e decisao rapida.",
  "Biblica: Seja fiel no pouco, cuide bem do que esta em suas maos.",
  "Motivacional: O movimento de hoje vira o crescimento de amanha.",
  "Financeira: Dinheiro parado em estoque errado tambem custa caro.",
];

let dashboardMessageIndex = 0;
let dashboardMessageTimer = null;

function metric(label, value, helper, tone = "") {
  return `
    <article class="metric-card ${tone}">
      <span>${label}</span>
      <strong>${value}</strong>
      <small>${helper}</small>
    </article>
  `;
}

function salesChart(sales) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    return date.toISOString().slice(0, 10);
  });
  const totals = days.map((day) =>
    sales
      .filter((sale) => sale.date.slice(0, 10) === day)
      .reduce((sum, sale) => sum + Number(sale.total), 0)
  );
  const max = Math.max(...totals, 1);

  return `
    <div class="chart-card">
      <div class="section-head">
        <div>
          <span class="eyebrow">Últimos 7 dias</span>
          <h2>Vendas</h2>
        </div>
        ${icon("chart")}
      </div>
      <div class="bar-chart">
        ${totals
          .map(
            (total, index) => `
              <div class="bar-column">
                <span style="height:${Math.max(12, (total / max) * 100)}%"></span>
                <small>${days[index].slice(5).replace("-", "/")}</small>
              </div>
            `
          )
          .join("")}
      </div>
    </div>
  `;
}

function wireDashboard() {
  document.querySelector("[data-toggle-values]")?.addEventListener("click", () => {
    updateState((state) => {
      state.settings.hideValues = !state.settings.hideValues;
    });
    toast("Visualizacao de valores atualizada.");
  });

  const message = document.querySelector("[data-dashboard-message]");
  if (message) {
    clearInterval(dashboardMessageTimer);
    message.textContent = dashboardMessages[dashboardMessageIndex];
    dashboardMessageTimer = setInterval(() => {
      dashboardMessageIndex = (dashboardMessageIndex + 1) % dashboardMessages.length;
      message.classList.add("changing");
      setTimeout(() => {
        message.textContent = dashboardMessages[dashboardMessageIndex];
        message.classList.remove("changing");
      }, 180);
    }, 4500);
  }
}

function renderDashboard() {
  const state = loadState();
  const user = state.users.find((item) => item.id === state.session);
  const hideValues = Boolean(state.settings.hideValues || user?.role === "cashier");
  const todaySales = state.sales.filter((sale) => isToday(sale.date));
  const todayIncome = state.cashMovements
    .filter((item) => isToday(item.date) && item.type === "entrada")
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const todayExpense = state.cashMovements
    .filter((item) => isToday(item.date) && item.type === "saida")
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const lowStock = state.products.filter((product) => Number(product.stock) <= Number(product.minStock));
  const openReceivables = (state.accountsReceivable || []).filter((item) => item.status === "open");
  const receivableTotal = openReceivables.reduce((sum, item) => sum + Number(item.amount), 0);
  const showReceivables = hasPlanFeature(state, "receivables");
  const recent = [...state.stockMovements].sort(byDateDesc).slice(0, 6);
  queueMicrotask(wireDashboard);

  return `
    <div class="page-grid">
      <section class="hero-band">
        <div>
          <span class="eyebrow">Hoje</span>
          <h2>Controle rápido para o dia render mais.</h2>
          <p>Veja vendas, estoque crítico e movimentações em tempo real.</p>
          <div class="message-ticker">
            <span data-dashboard-message>${dashboardMessages[dashboardMessageIndex]}</span>
          </div>
        </div>
        <div class="hero-actions">
          <button class="button soft" type="button" data-toggle-values>${hideValues ? "Mostrar valores" : "Ocultar valores"}</button>
          <button class="button primary" data-route="/sale">${icon("cart")} Nova venda</button>
          <button class="button soft" data-route="/products">${icon("plus")} Produto</button>
        </div>
      </section>

      <section class="metrics-grid">
        ${metric("Vendas de hoje", displayMoney(todaySales.reduce((sum, sale) => sum + sale.total, 0), hideValues), `${todaySales.length} vendas registradas`, "green")}
        ${metric("Saldo do dia", displayMoney(todayIncome - todayExpense, hideValues), `${displayMoney(todayIncome, hideValues)} entrando`, "")}
        ${metric("Estoque baixo", lowStock.length, "Produtos pedindo reposição", "amber")}
        ${showReceivables ? metric("A receber", displayMoney(receivableTotal, hideValues), `${openReceivables.length} vendas fiado`, "") : metric("Produtos ativos", state.products.length, "Catalogo organizado", "")}
      </section>

      <section class="dashboard-columns">
        ${salesChart(state.sales)}
        <div class="panel">
          <div class="section-head">
            <div>
              <span class="eyebrow">Alertas</span>
              <h2>Baixo estoque</h2>
            </div>
          </div>
          <div class="list-stack">
            ${
              lowStock.length
                ? lowStock
                    .map(
                      (product) => `
                        <div class="list-row">
                          <div>
                            <strong>${product.name}</strong>
                            <small>${product.category} · minimo ${product.minStock}</small>
                          </div>
                          <span class="badge danger">${product.stock} un.</span>
                        </div>
                      `
                    )
                    .join("")
                : '<p class="empty-state">Nenhum produto em alerta.</p>'
            }
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Movimentos recentes</span>
            <h2>Estoque e vendas</h2>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Data</th><th>Produto</th><th>Tipo</th><th>Qtd.</th><th>Motivo</th></tr></thead>
            <tbody>
              ${recent
                .map(
                  (item) => `
                    <tr>
                      <td>${shortDate(item.date)}</td>
                      <td>${productName(state, item.productId)}</td>
                      <td><span class="badge ${item.type === "entrada" ? "success" : "warning"}">${item.type}</span></td>
                      <td>${item.qty}</td>
                      <td>${item.reason}</td>
                    </tr>
                  `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </section>

      <section class="panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Ultimas vendas</span>
            <h2>Clientes atendidos</h2>
          </div>
        </div>
        <div class="cards-grid">
          ${state.sales
            .slice()
            .sort(byDateDesc)
            .slice(0, 3)
            .map(
              (sale) => `
                <article class="mini-card">
                  <strong>${customerName(state, sale.customerId)}</strong>
                  <span>${shortDate(sale.date)}</span>
                  <b>${displayMoney(sale.total, hideValues)}</b>
                </article>
              `
            )
            .join("")}
        </div>
      </section>
    </div>
  `;
}


/* assets/js/views/productsView.js */

let editingId = null;
let productQuery = "";
let scannedBarcode = "";

const categoryRules = [
  { category: "Agro", words: ["racao", "ração", "fertilizante", "adubo", "semente", "milho", "soja", "inseticida", "herbicida"] },
  { category: "Mercado", words: ["arroz", "feijao", "feijão", "acucar", "açucar", "oleo", "óleo", "leite", "macarrao", "macarrão"] },
  { category: "Bebidas", words: ["agua", "água", "refrigerante", "suco", "cerveja", "vinho"] },
  { category: "Limpeza", words: ["detergente", "sabao", "sabão", "amaciante", "desinfetante", "alcool", "álcool"] },
  { category: "Higiene", words: ["sabonete", "shampoo", "creme dental", "papel higienico", "papel higiênico"] },
  { category: "Mercearia", words: ["cafe", "café", "biscoito", "farinha", "sal", "tempero"] },
];

function guessCategory(name) {
  const normalized = normalize(name);
  return categoryRules.find((rule) => rule.words.some((word) => normalized.includes(normalize(word))))?.category || "";
}

function csvTemplate() {
  return [
    "nome,categoria,preco,custo,estoque_minimo,estoque_atual,codigo_barras",
    "Arroz Tipo 1 5kg,Mercado,28.50,21.20,10,34,7891000200022",
    "Racao Premium 20kg,Agro,129.90,92.50,8,7,7891000100011",
  ].join("\n");
}

function downloadCsvTemplate() {
  const blob = new Blob([csvTemplate()], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "modelo-importacao-estoq.csv";
  link.click();
  URL.revokeObjectURL(url);
}

function csvValue(value) {
  const text = String(value ?? "");
  return /[;"\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function csvNumber(value) {
  return Number(value || 0).toFixed(2).replace(".", ",");
}

function productsForCurrentFilter(state) {
  return state.products.filter((product) =>
    normalize(`${product.name} ${product.category} ${product.barcode}`).includes(normalize(productQuery))
  );
}

function downloadProductsCsv() {
  const state = loadState();
  const products = productsForCurrentFilter(state);
  const headers = [
    "Codigo de barras",
    "Produto",
    "Categoria",
    "Preco de venda",
    "Custo",
    "Estoque atual",
    "Estoque minimo",
    "Status do estoque",
    "Valor de venda em estoque",
    "Custo em estoque",
    "SKU",
    "Unidade",
    "Status",
    "NCM",
    "CFOP",
  ];

  const lines = [
    headers.join(";"),
    ...products.map((product) => {
      const stock = Number(product.stock || 0);
      const minStock = Number(product.minStock || 0);
      return [
        product.barcode || "",
        product.name,
        product.category || "",
        csvNumber(product.price),
        csvNumber(product.cost),
        stock,
        minStock,
        stock <= minStock ? "Estoque baixo" : "OK",
        csvNumber(stock * Number(product.price || 0)),
        csvNumber(stock * Number(product.cost || 0)),
        product.sku || "",
        product.unit || "un",
        product.active === false ? "Inativo" : "Ativo",
        product.ncm || "",
        product.cfop || "",
      ]
        .map(csvValue)
        .join(";");
    }),
  ];

  const blob = new Blob([`\uFEFF${lines.join("\n")}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `estoq-produtos-${new Date().toISOString().slice(0, 10)}.csv`;
  link.click();
  URL.revokeObjectURL(url);
  toast(`${products.length} produtos exportados.`);
}

function splitCsvLine(line, delimiter) {
  const cells = [];
  let current = "";
  let quoted = false;

  for (let index = 0; index < line.length; index++) {
    const char = line[index];
    const next = line[index + 1];
    if (char === '"' && next === '"') {
      current += '"';
      index++;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      cells.push(current.trim());
      current = "";
    } else {
      current += char;
    }
  }

  cells.push(current.trim());
  return cells;
}

function getCell(row, aliases) {
  for (const alias of aliases) {
    const key = Object.keys(row).find((item) => normalize(item) === normalize(alias));
    if (key && row[key] !== undefined) return row[key];
  }
  return "";
}

function parseImportCsv(text, defaultMinStock) {
  const lines = text
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) return { rows: [], errors: ["A planilha precisa ter cabecalho e pelo menos um produto."] };

  const delimiter = (lines[0].match(/;/g) || []).length > (lines[0].match(/,/g) || []).length ? ";" : ",";
  const headers = splitCsvLine(lines[0], delimiter);
  const rows = [];
  const errors = [];

  lines.slice(1).forEach((line, index) => {
    const values = splitCsvLine(line, delimiter);
    const raw = Object.fromEntries(headers.map((header, cellIndex) => [header, values[cellIndex] || ""]));
    const name = getCell(raw, ["nome", "produto", "name"]).trim();
    if (!name) {
      errors.push(`Linha ${index + 2}: produto sem nome.`);
      return;
    }

    rows.push({
      name,
      category: getCell(raw, ["categoria", "category"]).trim() || guessCategory(name) || "Geral",
      price: parseMoneyInput(getCell(raw, ["preco", "preco_venda", "valor", "price"])),
      cost: parseMoneyInput(getCell(raw, ["custo", "cost"])),
      minStock: Number(getCell(raw, ["estoque_minimo", "minimo", "min_stock", "minStock"]) || defaultMinStock || 0),
      stock: Number(getCell(raw, ["estoque_atual", "estoque", "quantidade", "stock"]) || 0),
      barcode: getCell(raw, ["codigo_barras", "codigo", "barcode", "ean"]).trim(),
      sku: getCell(raw, ["sku", "codigo_interno"]).trim(),
      unit: getCell(raw, ["unidade", "unit"]).trim() || "un",
      active: normalize(getCell(raw, ["status", "ativo"])) !== "inativo",
      ncm: getCell(raw, ["ncm"]).trim(),
      cfop: getCell(raw, ["cfop"]).trim(),
    });
  });

  return { rows, errors };
}

function confirmImport(rows) {
  let created = 0;
  let updated = 0;

  updateState((state) => {
    rows.forEach((row) => {
      const existingIndex = row.barcode
        ? state.products.findIndex((product) => product.barcode === row.barcode)
        : state.products.findIndex((product) => normalize(product.name) === normalize(row.name));

      if (existingIndex >= 0) {
        state.products[existingIndex] = { ...state.products[existingIndex], ...row };
        updated++;
      } else {
        state.products.unshift({ id: createId("prd"), ...row });
        created++;
      }
    });
    addAudit(state, "Importacao de estoque", `${created} criados, ${updated} atualizados`);
  });

  toast(`${created} produtos importados, ${updated} atualizados.`);
}

function openImportPreview(rows, errors = []) {
  const modal = document.createElement("div");
  modal.className = "payment-modal";
  modal.innerHTML = `
    <div class="payment-panel import-panel">
      <span class="eyebrow">Migracao de estoque</span>
      <h2>Revisar importacao</h2>
      ${
        errors.length
          ? `<div class="alert-box"><strong>Avisos encontrados</strong>${errors
              .slice(0, 4)
              .map((error) => `<p>${error}</p>`)
              .join("")}</div>`
          : ""
      }
      <p class="muted">Produtos com mesmo codigo de barras serao atualizados. Os demais serao criados.</p>
      <div class="table-wrap import-table">
        <table>
          <thead><tr><th>Produto</th><th>Categoria</th><th>Venda</th><th>Custo</th><th>Estoque</th><th>Codigo</th></tr></thead>
          <tbody>
            ${rows
              .slice(0, 12)
              .map(
                (row) => `
                  <tr>
                    <td>${row.name}</td>
                    <td>${row.category}</td>
                    <td>${money(row.price)}</td>
                    <td>${money(row.cost)}</td>
                    <td>${row.stock}</td>
                    <td>${row.barcode || "Sem codigo"}</td>
                  </tr>
                `
              )
              .join("")}
          </tbody>
        </table>
      </div>
      <small class="muted">${rows.length} produtos prontos para importar.</small>
      <div class="form-actions">
        <button class="button ghost" type="button" data-close-import>Cancelar</button>
        <button class="button primary" type="button" data-confirm-import ${rows.length ? "" : "disabled"}>Confirmar importacao</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  modal.querySelector("[data-close-import]").addEventListener("click", () => modal.remove());
  modal.querySelector("[data-confirm-import]")?.addEventListener("click", () => {
    confirmImport(rows);
    modal.remove();
  });
}

function productForm(state) {
  const editing = state.products.find((product) => product.id === editingId);
  return `
    <form id="product-form" class="panel form-panel">
      <div class="section-head">
        <div>
          <span class="eyebrow">${editing ? "Editar" : "Novo produto"}</span>
          <h2>${editing ? editing.name : "Cadastrar produto"}</h2>
        </div>
        <button class="button soft" type="button" data-scan-product>${icon("scan", 18)} Scan</button>
      </div>
      <div class="form-grid">
        <label>Produto
          <input name="name" required value="${editing?.name || ""}" placeholder="Ex: Racao 20kg" />
        </label>
        <label>Categoria
          <input name="category" required value="${editing?.category || ""}" placeholder="Agro, mercado..." />
        </label>
        <label>SKU / codigo interno
          <input name="sku" value="${editing?.sku || ""}" placeholder="Ex: MER-001" />
        </label>
        <label>Unidade
          <select name="unit">
            ${["un", "kg", "g", "l", "ml", "cx", "pct", "m"].map((unit) => `<option value="${unit}" ${(editing?.unit || "un") === unit ? "selected" : ""}>${unit}</option>`).join("")}
          </select>
        </label>
        <label>Preco de venda
          <input name="price" class="money-field" inputmode="decimal" required value="${editing ? moneyInputValue(editing.price) : ""}" placeholder="R$ 0,00" />
        </label>
        <label>Custo
          <input name="cost" class="money-field" inputmode="decimal" required value="${editing ? moneyInputValue(editing.cost) : ""}" placeholder="R$ 0,00" />
        </label>
        <label>Estoque
          <input name="stock" type="number" min="0" required value="${editing?.stock || 0}" />
        </label>
        <label>Estoque minimo
          <input name="minStock" type="number" min="0" required value="${editing?.minStock || state.settings.lowStockDefault}" />
        </label>
        <label class="span-2">Código de barras / QR
          <input name="barcode" value="${editing?.barcode || scannedBarcode}" placeholder="789..." />
        </label>
        <label>Status
          <select name="active">
            <option value="true" ${editing?.active === false ? "" : "selected"}>Ativo</option>
            <option value="false" ${editing?.active === false ? "selected" : ""}>Inativo</option>
          </select>
        </label>
        <label>NCM
          <input name="ncm" value="${editing?.ncm || ""}" placeholder="Opcional" />
        </label>
        <label>CFOP
          <input name="cfop" value="${editing?.cfop || ""}" placeholder="Opcional" />
        </label>
      </div>
      <div class="form-actions">
        ${editing ? '<button class="button ghost" type="button" data-cancel-edit>Cancelar</button>' : ""}
        <button class="button primary" type="submit">${editing ? "Salvar produto" : "Adicionar produto"}</button>
      </div>
    </form>
  `;
}

function productList(state, canEditProducts = true) {
  const products = productsForCurrentFilter(state);
  const canImportExport = canEditProducts && hasPlanFeature(state, "importExport");

  return `
    <section class="panel">
      <div class="section-head">
        <div>
          <span class="eyebrow">Catalogo</span>
          <h2>Produtos</h2>
        </div>
        ${
          canImportExport
            ? `<div class="product-tools">
                <button class="button soft" type="button" data-download-template>Modelo CSV</button>
                <button class="button soft" type="button" data-export-products>Exportar planilha</button>
                <button class="button primary" type="button" data-open-import>Importar estoque</button>
                <input id="stock-import-file" type="file" accept=".csv,text/csv" hidden />
              </div>`
            : ""
        }
      </div>
      <input class="search-input table-search" id="product-search" placeholder="Buscar produto ou código" value="${productQuery}" />
      <div class="product-grid">
        ${products
          .map(
            (product) => `
              <article class="product-card">
                <div>
                  <span class="badge ${product.stock <= product.minStock ? "danger" : "success"}">
                    ${product.stock <= product.minStock ? "baixo" : "ok"}
                  </span>
                  <h3>${product.name}</h3>
                  <p>${product.category} · ${product.sku || "sem SKU"} · ${product.barcode || "sem código"}</p>
                </div>
                <div class="product-meta">
                  <strong>${money(product.price)}</strong>
                  <span>${product.stock} ${product.unit || "un"}</span>
                </div>
                <div class="product-margin">
                  <span>Margem</span>
                  <strong>${product.price ? Math.round(((Number(product.price) - Number(product.cost || 0)) / Number(product.price)) * 100) : 0}%</strong>
                  <small>${product.active === false ? "Inativo" : "Ativo"}</small>
                </div>
                ${
                  canEditProducts
                    ? `<div class="card-actions">
                        <button class="icon-button" data-edit-product="${product.id}" title="Editar">${icon("edit", 18)}</button>
                        <button class="icon-button danger" data-delete-product="${product.id}" title="Excluir">${icon("trash", 18)}</button>
                      </div>`
                    : ""
                }
              </article>
            `
          )
          .join("")}
      </div>
    </section>
  `;
}

function wireProducts() {
  const state = loadState();
  const user = state.users.find((item) => item.id === state.session);
  const canEditProducts = ["owner", "manager"].includes(user?.role || "cashier");
  const form = document.getElementById("product-form");
  const search = document.getElementById("product-search");
  const importFile = document.getElementById("stock-import-file");
  const nameInput = form?.querySelector('[name="name"]');
  const categoryInput = form?.querySelector('[name="category"]');
  let categoryTouched = Boolean(categoryInput?.value);

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!canEditProducts) {
      toast("Seu usuario pode consultar produtos, mas nao pode alterar cadastro.", "danger");
      return;
    }
    if (!editingId && state.products.length >= planLimit(state, "maxProducts")) {
      toast(`Seu plano permite ate ${planLimit(state, "maxProducts")} produtos.`, "danger");
      return;
    }
    const data = formData(form);
    const payload = {
      name: data.name,
      category: data.category,
      sku: data.sku,
      unit: data.unit,
      price: parseMoneyInput(data.price),
      cost: parseMoneyInput(data.cost),
      stock: Number(data.stock),
      minStock: Number(data.minStock),
      barcode: data.barcode,
      active: data.active === "true",
      ncm: data.ncm,
      cfop: data.cfop,
    };

    updateState((state) => {
      if (editingId) {
        const index = state.products.findIndex((product) => product.id === editingId);
        state.products[index] = { ...state.products[index], ...payload };
        addAudit(state, "Produto atualizado", payload.name);
      } else {
        state.products.unshift({ id: createId("prd"), ...payload });
        addAudit(state, "Produto criado", payload.name);
      }
    });

    toast(editingId ? "Produto atualizado." : "Produto cadastrado.");
    editingId = null;
    scannedBarcode = "";
  });

  nameInput?.addEventListener("input", () => {
    if (categoryTouched) return;
    const category = guessCategory(nameInput.value);
    if (category && categoryInput) categoryInput.value = category;
  });

  categoryInput?.addEventListener("input", () => {
    categoryTouched = true;
  });

  form?.querySelectorAll(".money-field").forEach((input) => {
    input.addEventListener("focus", () => {
      input.value = String(parseMoneyInput(input.value) || "").replace(".", ",");
    });
    input.addEventListener("blur", () => {
      input.value = moneyInputValue(parseMoneyInput(input.value));
    });
  });

  search?.addEventListener("input", (event) => {
    productQuery = event.target.value;
    window.dispatchEvent(new CustomEvent("state:changed"));
  });

  document.querySelector("[data-download-template]")?.addEventListener("click", downloadCsvTemplate);
  document.querySelector("[data-export-products]")?.addEventListener("click", downloadProductsCsv);

  document.querySelector("[data-open-import]")?.addEventListener("click", () => {
    importFile?.click();
  });

  importFile?.addEventListener("change", async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const { rows, errors } = parseImportCsv(text, loadState().settings.lowStockDefault);
    openImportPreview(rows, errors);
    importFile.value = "";
  });

  document.querySelectorAll("[data-edit-product]").forEach((button) => {
    button.addEventListener("click", () => {
      editingId = button.dataset.editProduct;
      window.dispatchEvent(new CustomEvent("state:changed"));
    });
  });

  document.querySelectorAll("[data-delete-product]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!canEditProducts) {
        toast("Seu usuario nao pode excluir produtos.", "danger");
        return;
      }
      updateState((state) => {
        state.products = state.products.filter((product) => product.id !== button.dataset.deleteProduct);
      });
      toast("Produto removido.", "warning");
    });
  });

  document.querySelector("[data-cancel-edit]")?.addEventListener("click", () => {
    editingId = null;
    window.dispatchEvent(new CustomEvent("state:changed"));
  });

  document.querySelector("[data-scan-product]")?.addEventListener("click", () => {
    openScanner((code) => {
      scannedBarcode = code;
      productQuery = code;
      toast("Código carregado no produto.");
      window.dispatchEvent(new CustomEvent("state:changed"));
    });
  });
}

function renderProducts() {
  const state = loadState();
  const user = state.users.find((item) => item.id === state.session);
  const canEditProducts = ["owner", "manager"].includes(user?.role || "cashier");
  queueMicrotask(wireProducts);
  return `
    <div class="split-layout">
      ${
        canEditProducts
          ? productForm(state)
          : `<section class="panel">
              <div class="section-head">
                <div>
                  <span class="eyebrow">Consulta</span>
                  <h2>Produtos liberados para venda</h2>
                </div>
              </div>
              <div class="info-box">
                <strong>Acesso de caixa</strong>
                <p>Este usuario pode consultar produtos e vender, mas nao pode alterar preco, custo ou estoque.</p>
              </div>
            </section>`
      }
      ${productList(state, canEditProducts)}
    </div>
  `;
}


/* assets/js/views/inventoryView.js */

let inventorySelectedProduct = "";
let inventoryProductFilter = "";
let inventoryCategoryFilter = "todas";

function movementLabel(type) {
  if (type === "entrada") return "Entrada";
  if (type === "transferencia") return "Transferencia";
  return "Saida";
}

function wireInventory() {
  const form = document.getElementById("inventory-form");
  const settingsForm = document.getElementById("stock-settings-form");
  const productFilter = document.getElementById("stock-product-filter");
  const categoryFilter = document.getElementById("stock-category-filter");

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = formData(form);
    const qty = Number(data.qty);
    const type = data.type;

    updateState((state) => {
      const product = state.products.find((item) => item.id === data.productId);
      if (!product) return;

      if (type === "entrada") {
        product.stock = Number(product.stock) + qty;
      } else {
        product.stock = Math.max(0, Number(product.stock) - qty);
      }

      state.stockMovements.unshift({
        id: createId("mov"),
        date: new Date().toISOString(),
        productId: data.productId,
        type,
        qty,
        reason: data.reason || movementLabel(type),
      });
    });

    toast("Estoque atualizado.");
    form.reset();
    inventorySelectedProduct = "";
  });

  settingsForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = formData(settingsForm);
    updateState((state) => {
      state.settings.lowStockDefault = Number(data.lowStockDefault);
    });
    toast("Alerta padrao de estoque salvo.");
  });

  productFilter?.addEventListener("input", (event) => {
    inventoryProductFilter = event.target.value;
    window.dispatchEvent(new CustomEvent("state:changed"));
  });

  categoryFilter?.addEventListener("change", (event) => {
    inventoryCategoryFilter = event.target.value;
    window.dispatchEvent(new CustomEvent("state:changed"));
  });

  document.querySelector("[data-scan-inventory]")?.addEventListener("click", () => {
    openScanner((code) => {
      const state = loadState();
      const product = state.products.find((item) => item.barcode === code);
      if (!product) {
        toast("Produto nao encontrado para este codigo.", "warning");
        return;
      }
      inventorySelectedProduct = product.id;
      window.dispatchEvent(new CustomEvent("state:changed"));
      toast(`${product.name} carregado.`);
    });
  });
}

function renderInventory() {
  const state = loadState();
  const categories = [...new Set(state.products.map((product) => product.category).filter(Boolean))];
  const filteredProducts = state.products.filter((product) => {
    const matchesText = normalize(`${product.name} ${product.barcode}`).includes(normalize(inventoryProductFilter));
    const matchesCategory = inventoryCategoryFilter === "todas" || product.category === inventoryCategoryFilter;
    return matchesText && matchesCategory;
  });

  queueMicrotask(wireInventory);
  return `
    <div class="split-layout">
      <div class="page-grid">
        <form id="inventory-form" class="panel form-panel">
          <div class="section-head">
            <div>
              <span class="eyebrow">Movimentar</span>
              <h2>Entrada, saida e transferencia</h2>
            </div>
            <button class="button soft" type="button" data-scan-inventory>${icon("scan", 18)} Scan</button>
          </div>
          <div class="form-grid">
            <label class="span-2">Produto
              <select name="productId" required>
                <option value="">Selecione</option>
                ${state.products
                  .map(
                    (product) =>
                      `<option value="${product.id}" ${inventorySelectedProduct === product.id ? "selected" : ""}>${product.name} · ${product.stock} un.</option>`
                  )
                  .join("")}
              </select>
            </label>
            <label>Tipo
              <select name="type">
                <option value="entrada">Entrada</option>
                <option value="saida">Saida</option>
                <option value="transferencia">Transferencia</option>
              </select>
            </label>
            <label>Quantidade
              <input name="qty" type="number" min="1" required />
            </label>
            <label class="span-2">Motivo / destino
              <input name="reason" placeholder="Compra, ajuste, perda, transferencia para filial..." />
            </label>
          </div>
          <button class="button primary wide" type="submit">Registrar movimento</button>
        </form>

        <form id="stock-settings-form" class="panel form-panel">
          <div class="section-head">
            <div>
              <span class="eyebrow">Alerta</span>
              <h2>Padrao de estoque baixo</h2>
            </div>
          </div>
          <label>Quantidade minima padrao
            <input name="lowStockDefault" type="number" min="1" value="${state.settings.lowStockDefault}" />
          </label>
          <button class="button soft wide" type="submit">Salvar alerta padrao</button>
        </form>
      </div>

      <section class="panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Estoque atual</span>
            <h2>Consulta por produto e categoria</h2>
          </div>
        </div>
        <div class="filter-bar">
          <input class="search-input" id="stock-product-filter" placeholder="Filtrar por produto ou codigo" value="${inventoryProductFilter}" />
          <select id="stock-category-filter">
            <option value="todas">Todas as categorias</option>
            ${categories
              .map((category) => `<option value="${category}" ${inventoryCategoryFilter === category ? "selected" : ""}>${category}</option>`)
              .join("")}
          </select>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Produto</th><th>Categoria</th><th>Codigo</th><th>Estoque</th><th>Minimo</th><th>Status</th></tr></thead>
            <tbody>
              ${filteredProducts
                .map(
                  (product) => `
                    <tr>
                      <td>${product.name}</td>
                      <td>${product.category}</td>
                      <td>${product.barcode || "Sem codigo"}</td>
                      <td>${product.stock}</td>
                      <td>${product.minStock}</td>
                      <td><span class="badge ${product.stock <= product.minStock ? "danger" : "success"}">${product.stock <= product.minStock ? "baixo" : "ok"}</span></td>
                    </tr>
                  `
                )
                .join("")}
            </tbody>
          </table>
        </div>
        <div class="section-head compact-head">
          <div>
            <span class="eyebrow">Historico</span>
            <h2>Movimentos de estoque</h2>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Data</th><th>Produto</th><th>Tipo</th><th>Qtd.</th><th>Motivo</th></tr></thead>
            <tbody>
              ${state.stockMovements
                .slice()
                .sort(byDateDesc)
                .map(
                  (item) => `
                    <tr>
                      <td>${shortDate(item.date)}</td>
                      <td>${productName(state, item.productId)}</td>
                      <td><span class="badge ${item.type === "entrada" ? "success" : "warning"}">${movementLabel(item.type)}</span></td>
                      <td>${item.qty}</td>
                      <td>${item.reason}</td>
                    </tr>
                  `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;
}


/* assets/js/views/saleView.js */

let saleSelectedProduct = "";
let pendingSale = null;

function pixPayload(state, total) {
  return `${state.settings.pixKey || "pix@controlefacil.com"} | ${state.settings.companyName} | ${money(total)}`;
}

function qrCells(text) {
  const chars = Array.from(text);
  return Array.from({ length: 121 }, (_, index) => {
    const code = chars[index % Math.max(chars.length, 1)]?.charCodeAt(0) || 1;
    const filled = (code + index * 7) % 5 < 2 || index < 11 || index % 11 === 0;
    return `<span class="${filled ? "filled" : ""}"></span>`;
  }).join("");
}

function commitSale(data) {
  const qty = Number(data.qty);
  const state = loadState();
  const product = state.products.find((item) => item.id === data.productId);
  if (!product) return false;
  if (data.payment === "Fiado" && !hasPlanFeature(state, "receivables")) {
    toast("Venda fiado esta disponivel no Plano Profissional.", "danger");
    return false;
  }
  if (qty > Number(product.stock)) {
    toast("Quantidade maior que o estoque disponivel.", "danger");
    return false;
  }

  const total = qty * Number(product.price);
  const isCreditSale = data.payment === "Fiado";
  updateState((draft) => {
    const draftProduct = draft.products.find((item) => item.id === data.productId);
    draftProduct.stock = Number(draftProduct.stock) - qty;
    const saleId = createId("sal");
    draft.sales.unshift({
      id: saleId,
      date: new Date().toISOString(),
      customerId: data.customerId || "walkin",
      items: [{ productId: data.productId, qty, price: Number(draftProduct.price) }],
      payment: data.payment,
      status: isCreditSale ? "pending" : "paid",
      total,
    });
    draft.stockMovements.unshift({
      id: createId("mov"),
      date: new Date().toISOString(),
      productId: data.productId,
      type: "saida",
      qty,
      reason: `Venda ${saleId}`,
    });

    if (isCreditSale) {
      draft.accountsReceivable.unshift({
        id: createId("rec"),
        saleId,
        customerId: data.customerId || "walkin",
        date: new Date().toISOString(),
        dueDate: data.dueDate || "",
        amount: total,
        status: "open",
        description: `Venda fiado - ${draftProduct.name}`,
      });
      addAudit(draft, "Venda fiado registrada", `${draftProduct.name} - ${money(total)}`, "warning");
    } else {
      draft.cashMovements.unshift({
        id: createId("cash"),
        saleId,
        date: new Date().toISOString(),
        type: "entrada",
        description: `Venda realizada - ${draftProduct.name}`,
        amount: total,
        payment: data.payment,
      });
      addAudit(draft, "Venda registrada", `${draftProduct.name} - ${money(total)}`);
    }
  });

  saleSelectedProduct = "";
  toast(isCreditSale ? "Venda fiado registrada e estoque atualizado." : "Venda registrada e estoque atualizado.");
  return true;
}

function openPixConfirmation(data) {
  const state = loadState();
  const product = state.products.find((item) => item.id === data.productId);
  const total = Number(data.qty) * Number(product?.price || 0);
  pendingSale = data;
  const payload = pixPayload(state, total);
  const modal = document.createElement("div");
  modal.className = "payment-modal";
  modal.innerHTML = `
    <div class="payment-panel">
      <span class="eyebrow">Pagamento Pix</span>
      <h2>Confirmar recebimento</h2>
      <div class="pix-box">
        <div class="fake-qr">${qrCells(payload)}</div>
        <div>
          <small>Chave Pix</small>
          <strong>${state.settings.pixKey || "pix@controlefacil.com"}</strong>
          <p>${product?.name || "Produto"} · ${money(total)}</p>
        </div>
      </div>
      <div class="alert-box">
        <strong>Pagamento efetuado?</strong>
        <p>Confirme somente depois de receber o Pix. Cancelar volta para a venda sem baixar estoque.</p>
      </div>
      <div class="form-actions">
        <button class="button ghost danger-text" type="button" data-cancel-pix>Cancelar venda</button>
        <button class="button primary" type="button" data-confirm-pix>Pagamento efetuado</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  modal.querySelector("[data-cancel-pix]").addEventListener("click", () => {
    pendingSale = null;
    modal.remove();
    toast("Venda cancelada antes do pagamento.", "warning");
  });

  modal.querySelector("[data-confirm-pix]").addEventListener("click", () => {
    if (pendingSale && commitSale(pendingSale)) {
      pendingSale = null;
      modal.remove();
      document.getElementById("sale-form")?.reset();
    }
  });
}

function cancelSale(saleId, reason) {
  updateState((state) => {
    const user = state.users.find((item) => item.id === state.session);
    if (!["owner", "manager"].includes(user?.role || "owner")) return;
    const sale = state.sales.find((item) => item.id === saleId);
    if (!sale) return;
    if (sale.status === "refunded") return;

    sale.items.forEach((item) => {
      const product = state.products.find((productItem) => productItem.id === item.productId);
      if (product) product.stock = Number(product.stock) + Number(item.qty);
    });

    state.sales = state.sales.filter((item) => item.id !== saleId);
    state.accountsReceivable = (state.accountsReceivable || []).filter((item) => item.saleId !== saleId);
    state.cashMovements = state.cashMovements.filter(
      (item) =>
        item.saleId !== saleId &&
        !(
          !item.saleId &&
          item.type === "entrada" &&
          item.payment === sale.payment &&
          Number(item.amount) === Number(sale.total) &&
          item.date.slice(0, 10) === sale.date.slice(0, 10)
        )
    );
    state.stockMovements.unshift({
      id: createId("mov"),
      date: new Date().toISOString(),
      productId: sale.items[0].productId,
      type: "entrada",
      qty: sale.items.reduce((sum, item) => sum + Number(item.qty), 0),
      reason: `Cancelamento ${saleId}: ${reason}`,
    });
    addAudit(state, "Venda cancelada", `${saleId} · ${reason}`, "warning");
  });
  toast("Venda cancelada e estoque devolvido.", "warning");
}

function refundSale(saleId, reason) {
  updateState((state) => {
    const user = state.users.find((item) => item.id === state.session);
    if (!["owner", "manager"].includes(user?.role || "owner")) return;
    const sale = state.sales.find((item) => item.id === saleId);
    if (!sale || sale.status === "refunded") return;

    sale.items.forEach((item) => {
      const product = state.products.find((productItem) => productItem.id === item.productId);
      if (product) product.stock = Number(product.stock) + Number(item.qty);
    });

    sale.status = "refunded";
    state.stockMovements.unshift({
      id: createId("mov"),
      date: new Date().toISOString(),
      productId: sale.items[0].productId,
      type: "entrada",
      qty: sale.items.reduce((sum, item) => sum + Number(item.qty), 0),
      reason: `Estorno ${saleId}: ${reason}`,
    });
    const receivable = (state.accountsReceivable || []).find((item) => item.saleId === saleId);
    if (receivable) receivable.status = "canceled";
    if (sale.status === "paid") {
      state.cashMovements.unshift({
        id: createId("cash"),
        saleId,
        date: new Date().toISOString(),
        type: "saida",
        description: `Estorno de venda - ${productName(state, sale.items[0].productId)}`,
        amount: Number(sale.total),
        payment: sale.payment,
      });
    }
    addAudit(state, "Venda estornada", `${saleId} · ${reason}`, "warning");
  });
  toast("Venda estornada, estoque devolvido e caixa ajustado.", "warning");
}

function requireSalePassword(actionLabel, onSuccess) {
  const modal = document.createElement("div");
  modal.className = "payment-modal";
  modal.innerHTML = `
    <div class="payment-panel small-panel">
      <span class="eyebrow">Senha obrigatoria</span>
      <h2>${actionLabel}</h2>
      <label>Senha de autorizacao
        <input type="password" name="password" placeholder="Digite a senha" autofocus />
      </label>
      <label>Motivo
        <textarea name="reason" rows="3" placeholder="Explique o motivo" required></textarea>
      </label>
      <div class="form-actions">
        <button class="button ghost" type="button" data-close-password>Voltar</button>
        <button class="button primary" type="button" data-confirm-password>Confirmar</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  const passwordInput = modal.querySelector('[name="password"]');
  const reasonInput = modal.querySelector('[name="reason"]');
  passwordInput.focus();

  modal.querySelector("[data-close-password]").addEventListener("click", () => modal.remove());
  modal.querySelector("[data-confirm-password]").addEventListener("click", () => {
    const state = loadState();
    const expected = state.settings.cancellationPassword || "1234";
    if (passwordInput.value !== expected) {
      toast("Senha incorreta.", "danger");
      return;
    }
    if (!reasonInput.value.trim()) {
      toast("Informe o motivo.", "danger");
      return;
    }
    modal.remove();
    onSuccess(reasonInput.value.trim());
  });
}

function openSaleActionMenu(saleId) {
  const state = loadState();
  const sale = state.sales.find((item) => item.id === saleId);
  if (!sale) return;
  const user = state.users.find((item) => item.id === state.session);
  const canReverse = ["owner", "manager"].includes(user?.role || "owner");

  const modal = document.createElement("div");
  modal.className = "payment-modal";
  modal.innerHTML = `
    <div class="payment-panel small-panel">
      <span class="eyebrow">Acoes da venda</span>
      <h2>${money(sale.total)}</h2>
      <p class="muted">${shortDate(sale.date)} · ${customerName(state, sale.customerId)}</p>
      <div class="settings-actions vertical-actions">
        <button class="button ghost danger-text" type="button" data-action-cancel ${sale.status === "refunded" || !canReverse ? "disabled" : ""}>Cancelar venda</button>
        <button class="button soft" type="button" data-action-refund ${sale.status === "refunded" || !canReverse ? "disabled" : ""}>Estornar venda</button>
        <button class="button ghost" type="button" data-action-close>Voltar</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  modal.querySelector("[data-action-close]").addEventListener("click", () => modal.remove());
  modal.querySelector("[data-action-cancel]").addEventListener("click", () => {
    modal.remove();
    requireSalePassword("Cancelar venda", (reason) => cancelSale(saleId, reason));
  });
  modal.querySelector("[data-action-refund]")?.addEventListener("click", () => {
    modal.remove();
    requireSalePassword("Estornar venda", (reason) => refundSale(saleId, reason));
  });
}

function wireSale() {
  const form = document.getElementById("sale-form");
  const productSelect = form?.querySelector('[name="productId"]');
  const qtyInput = form?.querySelector('[name="qty"]');
  const paymentSelect = form?.querySelector('[name="payment"]');
  const dueDateField = document.querySelector("[data-due-date-field]");
  const totalPreview = document.getElementById("sale-total");

  const updatePreview = () => {
    const state = loadState();
    const product = state.products.find((item) => item.id === productSelect?.value);
    const qty = Number(qtyInput?.value || 0);
    if (totalPreview) totalPreview.textContent = money((product?.price || 0) * qty);
  };

  productSelect?.addEventListener("change", () => {
    saleSelectedProduct = productSelect.value;
    updatePreview();
  });
  qtyInput?.addEventListener("input", updatePreview);
  paymentSelect?.addEventListener("change", () => {
    if (dueDateField) dueDateField.hidden = paymentSelect.value !== "Fiado";
  });
  if (dueDateField && paymentSelect) dueDateField.hidden = paymentSelect.value !== "Fiado";
  updatePreview();

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = formData(form);
    const state = loadState();
    const product = state.products.find((item) => item.id === data.productId);
    if (!product) return;
    if (data.payment === "Fiado" && (!data.customerId || data.customerId === "walkin")) {
      toast("Venda fiado precisa de cliente cadastrado.", "danger");
      return;
    }
    if (Number(data.qty) > Number(product.stock)) {
      toast("Quantidade maior que o estoque disponivel.", "danger");
      return;
    }

    if (data.payment === "Pix") {
      openPixConfirmation(data);
      return;
    }

    if (commitSale(data)) form.reset();
  });

  document.querySelector("[data-scan-sale]")?.addEventListener("click", () => {
    openScanner((code) => {
      const state = loadState();
      const product = state.products.find((item) => item.barcode === code);
      if (!product) {
        toast("Produto nao encontrado para este codigo.", "warning");
        return;
      }
      saleSelectedProduct = product.id;
      window.dispatchEvent(new CustomEvent("state:changed"));
      toast(`${product.name} carregado.`);
    });
  });

  document.querySelectorAll("[data-sale-actions]").forEach((button) => {
    button.addEventListener("click", () => openSaleActionMenu(button.dataset.saleActions));
  });
}

function renderSale() {
  const state = loadState();
  const product = state.products.find((item) => item.id === saleSelectedProduct) || state.products[0];
  const allowReceivables = hasPlanFeature(state, "receivables");
  queueMicrotask(wireSale);

  return `
    <div class="split-layout">
      <form id="sale-form" class="panel form-panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Venda rapida</span>
            <h2>Nova venda</h2>
          </div>
          <button class="button soft" type="button" data-scan-sale>${icon("scan", 18)} Scan</button>
        </div>
        <div class="form-grid">
          <label class="span-2">Produto
            <select name="productId" required>
              ${state.products
                .filter((item) => item.active !== false)
                .map(
                  (item) =>
                    `<option value="${item.id}" ${item.id === product?.id ? "selected" : ""}>${item.name} · ${money(item.price)} · ${item.stock} un.</option>`
                )
                .join("")}
            </select>
          </label>
          <label>Quantidade
            <input name="qty" type="number" min="1" max="${product?.stock || 1}" value="1" required />
          </label>
          <label>Pagamento
            <select name="payment">
              <option>Pix</option>
              <option>Dinheiro</option>
              <option>Cartao debito</option>
              <option>Cartao credito</option>
              <option>Boleto</option>
              ${allowReceivables ? "<option>Fiado</option>" : ""}
            </select>
          </label>
          <label data-due-date-field>Vencimento do fiado
            <input name="dueDate" type="date" />
          </label>
          <label class="span-2">Cliente
            <select name="customerId">
              <option value="walkin">Cliente avulso / nao informado</option>
              ${state.customers
                .map(
                  (customer) =>
                    `<option value="${customer.id}">${customer.name} · ${customer.documentType?.toUpperCase() || "NAO INFORMADO"} ${customer.document || ""}</option>`
                )
                .join("")}
            </select>
          </label>
        </div>
        <div class="sale-total">
          <span>Total da venda</span>
          <strong id="sale-total">${money(product?.price || 0)}</strong>
        </div>
        <button class="button primary wide" type="submit">${icon("cart", 18)} Finalizar venda</button>
      </form>

      <section class="panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Historico</span>
            <h2>Vendas recentes</h2>
          </div>
        </div>
        <div class="list-stack">
          ${state.sales
            .slice()
            .sort(byDateDesc)
            .map(
              (sale) => `
                <div class="list-row">
                  <div>
                    <strong>${customerName(state, sale.customerId)}</strong>
                    <small>${shortDate(sale.date)} · ${productName(state, sale.items[0].productId)} · ${sale.payment}</small>
                  </div>
                  <div class="row-actions">
                    <span class="badge ${sale.status === "refunded" ? "warning" : sale.status === "pending" ? "danger" : "success"}">${sale.status === "refunded" ? "estornada" : sale.status === "pending" ? "a receber" : money(sale.total)}</span>
                    <button class="icon-button" data-sale-actions="${sale.id}" title="Acoes da venda">${icon("settings", 18)}</button>
                  </div>
                </div>
              `
            )
            .join("")}
        </div>
      </section>
    </div>
  `;
}


/* assets/js/views/cashView.js */

let cashPeriod = "day";

function periodLabel(period) {
  return { day: "hoje", week: "semana", month: "mes", year: "ano", all: "total" }[period] || "hoje";
}

function formatDueDate(value) {
  if (!value) return "Sem vencimento";
  return new Intl.DateTimeFormat("pt-BR", { day: "2-digit", month: "2-digit", year: "2-digit" }).format(new Date(`${value}T12:00:00`));
}

function openReceiveModal(receivableId) {
  const state = loadState();
  const receivable = state.accountsReceivable.find((item) => item.id === receivableId);
  if (!receivable) return;

  const modal = document.createElement("div");
  modal.className = "payment-modal";
  modal.innerHTML = `
    <div class="payment-panel small-panel">
      <span class="eyebrow">Conta a receber</span>
      <h2>${money(receivable.amount)}</h2>
      <p class="muted">${customerName(state, receivable.customerId)} - ${formatDueDate(receivable.dueDate)}</p>
      <label>Forma de recebimento
        <select name="payment">
          <option>Pix</option>
          <option>Dinheiro</option>
          <option>Cartao debito</option>
          <option>Cartao credito</option>
          <option>Transferencia</option>
        </select>
      </label>
      <div class="form-actions">
        <button class="button ghost" type="button" data-close-receive>Voltar</button>
        <button class="button primary" type="button" data-confirm-receive>Confirmar recebimento</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  modal.querySelector("[data-close-receive]").addEventListener("click", () => modal.remove());
  modal.querySelector("[data-confirm-receive]").addEventListener("click", () => {
    const payment = modal.querySelector('[name="payment"]').value;
    updateState((draft) => {
      const item = draft.accountsReceivable.find((entry) => entry.id === receivableId);
      if (!item || item.status !== "open") return;
      item.status = "paid";
      item.paidAt = new Date().toISOString();
      item.payment = payment;
      const sale = draft.sales.find((saleItem) => saleItem.id === item.saleId);
      if (sale) sale.status = "paid";
      draft.cashMovements.unshift({
        id: createId("cash"),
        saleId: item.saleId,
        receivableId: item.id,
        date: new Date().toISOString(),
        type: "entrada",
        description: `Recebimento fiado - ${customerName(draft, item.customerId)}`,
        amount: Number(item.amount),
        payment,
      });
      addAudit(draft, "Fiado recebido", `${customerName(draft, item.customerId)} - ${money(item.amount)}`, "success");
    });
    modal.remove();
    toast("Recebimento registrado no caixa.");
  });
}

function wireCash() {
  const form = document.getElementById("cash-form");
  const closingForm = document.getElementById("cash-closing-form");
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = formData(form);
    updateState((state) => {
      state.cashMovements.unshift({
        id: createId("cash"),
        date: new Date().toISOString(),
        type: "saida",
        description: data.description,
        amount: Number(data.amount),
        payment: data.payment,
      });
      addAudit(state, "Saida de caixa", `${data.description} · ${money(data.amount)}`);
    });
    toast("Despesa registrada no caixa.");
    form.reset();
  });

  closingForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = formData(closingForm);
    const state = loadState();
    const todayMovements = state.cashMovements.filter((item) => inPeriod(item.date, "day"));
    const income = todayMovements.filter((item) => item.type === "entrada").reduce((sum, item) => sum + Number(item.amount), 0);
    const expense = todayMovements.filter((item) => item.type === "saida").reduce((sum, item) => sum + Number(item.amount), 0);
    const expected = Number(data.openingAmount || 0) + income - expense;
    const counted = Number(data.countedAmount || 0);

    updateState((draft) => {
      draft.cashClosings.unshift({
        id: createId("close"),
        date: new Date().toISOString(),
        openingAmount: Number(data.openingAmount || 0),
        expectedAmount: expected,
        countedAmount: counted,
        difference: counted - expected,
        responsible: data.responsible,
        notes: data.notes,
      });
      addAudit(draft, "Fechamento de caixa", `Diferença ${money(counted - expected)}`, Math.abs(counted - expected) > 0 ? "warning" : "success");
    });

    toast("Fechamento de caixa registrado.");
    closingForm.reset();
  });

  document.querySelectorAll("[data-cash-period]").forEach((button) => {
    button.addEventListener("click", () => {
      cashPeriod = button.dataset.cashPeriod;
      window.dispatchEvent(new CustomEvent("state:changed"));
    });
  });

  document.querySelectorAll("[data-receive-account]").forEach((button) => {
    button.addEventListener("click", () => openReceiveModal(button.dataset.receiveAccount));
  });
}

function renderCash() {
  const state = loadState();
  const movements = state.cashMovements.filter((item) => inPeriod(item.date, cashPeriod));
  const income = movements.filter((item) => item.type === "entrada").reduce((sum, item) => sum + item.amount, 0);
  const expense = movements.filter((item) => item.type === "saida").reduce((sum, item) => sum + item.amount, 0);
  const openReceivables = (state.accountsReceivable || []).filter((item) => item.status === "open");
  const allowReceivables = hasPlanFeature(state, "receivables");
  const openTotal = openReceivables.reduce((sum, item) => sum + Number(item.amount), 0);
  queueMicrotask(wireCash);

  return `
    <div class="page-grid">
      <section class="metrics-grid">
        <article class="metric-card green"><span>Entradas ${periodLabel(cashPeriod)}</span><strong>${money(income)}</strong><small>Vendas realizadas</small></article>
        <article class="metric-card amber"><span>Saidas ${periodLabel(cashPeriod)}</span><strong>${money(expense)}</strong><small>Despesas registradas</small></article>
        <article class="metric-card"><span>Saldo ${periodLabel(cashPeriod)}</span><strong>${money(income - expense)}</strong><small>Resultado filtrado</small></article>
        ${allowReceivables ? `<article class="metric-card"><span>A receber</span><strong>${money(openTotal)}</strong><small>${openReceivables.length} contas em aberto</small></article>` : ""}
      </section>
      <div class="split-layout">
        <form id="cash-form" class="panel form-panel">
          <div class="section-head">
            <div>
              <span class="eyebrow">Caixa</span>
              <h2>Nova despesa</h2>
            </div>
          </div>
          <div class="form-grid">
            <label>Valor
              <input name="amount" type="number" step="0.01" min="0" required />
            </label>
            <label>Pagamento
              <select name="payment">
                <option>Pix</option>
                <option>Dinheiro</option>
                <option>Cartao</option>
                <option>Boleto</option>
                <option>Transferencia</option>
              </select>
            </label>
            <label class="span-2">Descricao
              <input name="description" required placeholder="Ex: Compra de embalagem" />
            </label>
          </div>
          <button class="button primary wide" type="submit">Registrar saida</button>
        </form>
        <form id="cash-closing-form" class="panel form-panel">
          <div class="section-head">
            <div>
              <span class="eyebrow">Fechamento</span>
              <h2>Fechar caixa</h2>
            </div>
          </div>
          <div class="form-grid">
            <label>Saldo inicial
              <input name="openingAmount" type="number" step="0.01" min="0" value="0" />
            </label>
            <label>Valor contado
              <input name="countedAmount" type="number" step="0.01" min="0" required />
            </label>
            <label class="span-2">Responsavel
              <input name="responsible" required placeholder="Quem fechou o caixa" />
            </label>
            <label class="span-2">Observacoes
              <input name="notes" placeholder="Ex: diferença por troco, sangria..." />
            </label>
          </div>
          <button class="button soft wide" type="submit">Registrar fechamento</button>
        </form>
        <section class="panel">
          <div class="section-head">
            <div>
              <span class="eyebrow">Historico</span>
              <h2>Fluxo de caixa</h2>
            </div>
          </div>
          <div class="segmented">
            <button class="${cashPeriod === "day" ? "active" : ""}" data-cash-period="day">Dia</button>
            <button class="${cashPeriod === "week" ? "active" : ""}" data-cash-period="week">Semana</button>
            <button class="${cashPeriod === "month" ? "active" : ""}" data-cash-period="month">Mes</button>
            <button class="${cashPeriod === "year" ? "active" : ""}" data-cash-period="year">Ano</button>
            <button class="${cashPeriod === "all" ? "active" : ""}" data-cash-period="all">Todos</button>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Data</th><th>Descricao</th><th>Tipo</th><th>Pagamento</th><th>Valor</th></tr></thead>
              <tbody>
                ${movements
                  .slice()
                  .sort(byDateDesc)
                  .map(
                    (item) => `
                      <tr>
                        <td>${shortDate(item.date)}</td>
                        <td>${item.description}</td>
                        <td><span class="badge ${item.type === "entrada" ? "success" : "warning"}">${item.type === "entrada" ? "Venda" : "Saida"}</span></td>
                        <td>${item.payment}</td>
                        <td>${money(item.amount)}</td>
                      </tr>
                    `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
          ${
            allowReceivables
              ? `<div class="section-head compact-head">
                  <div>
                    <span class="eyebrow">Fiado</span>
                    <h2>Contas a receber</h2>
                  </div>
                </div>
                <div class="table-wrap">
                  <table>
                    <thead><tr><th>Cliente</th><th>Descricao</th><th>Vencimento</th><th>Valor</th><th>Acao</th></tr></thead>
                    <tbody>
                      ${openReceivables
                        .slice()
                        .sort(byDateDesc)
                        .map(
                          (item) => `
                            <tr>
                              <td>${customerName(state, item.customerId)}</td>
                              <td>${item.description || "Venda fiado"}</td>
                              <td>${formatDueDate(item.dueDate)}</td>
                              <td>${money(item.amount)}</td>
                              <td><button class="button soft" type="button" data-receive-account="${item.id}">Receber</button></td>
                            </tr>
                          `
                        )
                        .join("") || '<tr><td colspan="5">Nenhuma conta em aberto.</td></tr>'}
                    </tbody>
                  </table>
                </div>`
              : `<div class="info-box compact-head"><strong>Contas a receber</strong><p>Venda fiado e recebimentos ficam disponiveis no Plano Profissional.</p></div>`
          }
          <div class="section-head compact-head">
            <div>
              <span class="eyebrow">Fechamentos</span>
              <h2>Conferencias recentes</h2>
            </div>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Data</th><th>Responsavel</th><th>Esperado</th><th>Contado</th><th>Diferença</th></tr></thead>
              <tbody>
                ${state.cashClosings
                  .slice()
                  .sort(byDateDesc)
                  .map(
                    (closing) => `
                      <tr>
                        <td>${shortDate(closing.date)}</td>
                        <td>${closing.responsible}</td>
                        <td>${money(closing.expectedAmount)}</td>
                        <td>${money(closing.countedAmount)}</td>
                        <td><span class="badge ${Number(closing.difference) === 0 ? "success" : "warning"}">${money(closing.difference)}</span></td>
                      </tr>
                    `
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  `;
}


/* assets/js/views/reportsView.js */

let reportPeriod = "month";

function periodLabel(period) {
  return { day: "hoje", week: "semana", month: "mes", year: "ano", all: "todos" }[period] || "mes";
}

function saleCost(state, sale) {
  return sale.items.reduce((sum, item) => {
    const product = state.products.find((entry) => entry.id === item.productId);
    return sum + Number(product?.cost || 0) * Number(item.qty || 0);
  }, 0);
}

function metric(label, value, helper, tone = "") {
  return `
    <article class="metric-card ${tone}">
      <span>${label}</span>
      <strong>${value}</strong>
      <small>${helper}</small>
    </article>
  `;
}

function wireReports() {
  document.querySelectorAll("[data-report-period]").forEach((button) => {
    button.addEventListener("click", () => {
      reportPeriod = button.dataset.reportPeriod;
      window.dispatchEvent(new CustomEvent("state:changed"));
    });
  });
}

function renderReports() {
  const state = loadState();
  const sales = state.sales.filter((sale) => sale.status !== "refunded" && inPeriod(sale.date, reportPeriod));
  const paidSales = sales.filter((sale) => sale.status !== "pending");
  const gross = sales.reduce((sum, sale) => sum + Number(sale.total), 0);
  const received = paidSales.reduce((sum, sale) => sum + Number(sale.total), 0);
  const pending = (state.accountsReceivable || [])
    .filter((item) => item.status === "open" && inPeriod(item.date, reportPeriod))
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const cost = sales.reduce((sum, sale) => sum + saleCost(state, sale), 0);
  const profit = gross - cost;
  const margin = gross > 0 ? Math.round((profit / gross) * 100) : 0;
  const stockCost = state.products.reduce((sum, product) => sum + Number(product.cost || 0) * Number(product.stock || 0), 0);
  const stockSaleValue = state.products.reduce((sum, product) => sum + Number(product.price || 0) * Number(product.stock || 0), 0);
  const lowStock = state.products.filter((product) => Number(product.stock) <= Number(product.minStock));

  const productRows = new Map();
  sales.forEach((sale) => {
    sale.items.forEach((item) => {
      const row = productRows.get(item.productId) || { productId: item.productId, qty: 0, total: 0 };
      row.qty += Number(item.qty || 0);
      row.total += Number(item.qty || 0) * Number(item.price || 0);
      productRows.set(item.productId, row);
    });
  });

  const paymentRows = new Map();
  sales.forEach((sale) => {
    const row = paymentRows.get(sale.payment) || { payment: sale.payment, count: 0, total: 0 };
    row.count += 1;
    row.total += Number(sale.total || 0);
    paymentRows.set(sale.payment, row);
  });

  queueMicrotask(wireReports);

  return `
    <div class="page-grid">
      <section class="panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Gestao</span>
            <h2>Relatorios do periodo</h2>
          </div>
        </div>
        <div class="segmented">
          <button class="${reportPeriod === "day" ? "active" : ""}" data-report-period="day">Dia</button>
          <button class="${reportPeriod === "week" ? "active" : ""}" data-report-period="week">Semana</button>
          <button class="${reportPeriod === "month" ? "active" : ""}" data-report-period="month">Mes</button>
          <button class="${reportPeriod === "year" ? "active" : ""}" data-report-period="year">Ano</button>
          <button class="${reportPeriod === "all" ? "active" : ""}" data-report-period="all">Todos</button>
        </div>
      </section>

      <section class="metrics-grid">
        ${metric("Vendido no " + periodLabel(reportPeriod), money(gross), `${sales.length} vendas validas`, "green")}
        ${metric("Recebido", money(received), "Entrou no caixa", "")}
        ${metric("A receber", money(pending), "Fiado em aberto", "amber")}
        ${metric("Lucro estimado", money(profit), `${margin}% de margem`, profit >= 0 ? "green" : "amber")}
      </section>

      <section class="metrics-grid">
        ${metric("Custo vendido", money(cost), "Baseado no custo cadastrado", "")}
        ${metric("Valor em estoque", money(stockSaleValue), "Preco de venda atual", "")}
        ${metric("Custo em estoque", money(stockCost), "Capital parado", "amber")}
        ${metric("Estoque baixo", lowStock.length, "Produtos para repor", lowStock.length ? "amber" : "green")}
      </section>

      <section class="dashboard-columns">
        <div class="panel">
          <div class="section-head">
            <div>
              <span class="eyebrow">Produtos</span>
              <h2>Mais vendidos</h2>
            </div>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Produto</th><th>Qtd.</th><th>Total</th></tr></thead>
              <tbody>
                ${Array.from(productRows.values())
                  .sort((a, b) => b.qty - a.qty)
                  .slice(0, 8)
                  .map(
                    (row) => `
                      <tr>
                        <td>${productName(state, row.productId)}</td>
                        <td>${row.qty}</td>
                        <td>${money(row.total)}</td>
                      </tr>
                    `
                  )
                  .join("") || '<tr><td colspan="3">Sem vendas no periodo.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>

        <div class="panel">
          <div class="section-head">
            <div>
              <span class="eyebrow">Pagamentos</span>
              <h2>Resumo por forma</h2>
            </div>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Forma</th><th>Vendas</th><th>Total</th></tr></thead>
              <tbody>
                ${Array.from(paymentRows.values())
                  .sort((a, b) => b.total - a.total)
                  .map(
                    (row) => `
                      <tr>
                        <td>${row.payment}</td>
                        <td>${row.count}</td>
                        <td>${money(row.total)}</td>
                      </tr>
                    `
                  )
                  .join("") || '<tr><td colspan="3">Sem pagamentos no periodo.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Vendas</span>
            <h2>Ultimas vendas analisadas</h2>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Data</th><th>Cliente</th><th>Produto</th><th>Status</th><th>Total</th></tr></thead>
            <tbody>
              ${sales
                .slice(0, 12)
                .map(
                  (sale) => `
                    <tr>
                      <td>${shortDate(sale.date)}</td>
                      <td>${customerName(state, sale.customerId)}</td>
                      <td>${productName(state, sale.items[0].productId)}</td>
                      <td><span class="badge ${sale.status === "pending" ? "warning" : "success"}">${sale.status === "pending" ? "a receber" : "recebida"}</span></td>
                      <td>${money(sale.total)}</td>
                    </tr>
                  `
                )
                .join("") || '<tr><td colspan="5">Sem vendas no periodo.</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;
}


/* assets/js/views/suppliersView.js */

function wireSuppliers() {
  const supplierForm = document.getElementById("supplier-form");
  const purchaseForm = document.getElementById("purchase-form");

  supplierForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = formData(supplierForm);
    updateState((state) => {
      state.suppliers.unshift({
        id: createId("sup"),
        name: data.name,
        phone: data.phone,
        document: data.document,
        contact: data.contact,
        notes: data.notes,
      });
      addAudit(state, "Fornecedor criado", data.name);
    });
    toast("Fornecedor cadastrado.");
    supplierForm.reset();
  });

  purchaseForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = formData(purchaseForm);
    const qty = Number(data.qty);
    const unitCost = Number(data.unitCost);
    const total = qty * unitCost;

    updateState((state) => {
      const product = state.products.find((item) => item.id === data.productId);
      if (!product) return;

      product.stock = Number(product.stock) + qty;
      product.cost = unitCost;
      const purchaseId = createId("pur");
      state.purchases.unshift({
        id: purchaseId,
        date: new Date().toISOString(),
        supplierId: data.supplierId,
        productId: data.productId,
        qty,
        unitCost,
        total,
        payment: data.payment,
      });
      state.stockMovements.unshift({
        id: createId("mov"),
        date: new Date().toISOString(),
        productId: data.productId,
        type: "entrada",
        qty,
        reason: `Compra fornecedor ${purchaseId}`,
      });
      state.cashMovements.unshift({
        id: createId("cash"),
        purchaseId,
        date: new Date().toISOString(),
        type: "saida",
        description: `Compra fornecedor - ${product.name}`,
        amount: total,
        payment: data.payment,
      });
      addAudit(state, "Compra registrada", `${product.name} · ${qty} ${product.unit || "un"} · ${money(total)}`);
    });

    toast("Compra registrada e estoque atualizado.");
    purchaseForm.reset();
  });
}

function supplierName(state, supplierId) {
  return state.suppliers.find((supplier) => supplier.id === supplierId)?.name || "Fornecedor removido";
}

function renderSuppliers() {
  const state = loadState();
  queueMicrotask(wireSuppliers);

  return `
    <div class="split-layout">
      <div class="page-grid">
        <form id="supplier-form" class="panel form-panel">
          <div class="section-head">
            <div>
              <span class="eyebrow">Fornecedor</span>
              <h2>Novo fornecedor</h2>
            </div>
          </div>
          <div class="form-grid">
            <label class="span-2">Nome
              <input name="name" required placeholder="Nome do fornecedor" />
            </label>
            <label>Telefone
              <input name="phone" placeholder="(00) 00000-0000" />
            </label>
            <label>CNPJ
              <input name="document" placeholder="00.000.000/0000-00" />
            </label>
            <label class="span-2">Contato
              <input name="contact" placeholder="Pessoa responsavel" />
            </label>
            <label class="span-2">Observacoes
              <textarea name="notes" rows="3" placeholder="Produtos, prazos, combinados..."></textarea>
            </label>
          </div>
          <button class="button primary wide" type="submit">Salvar fornecedor</button>
        </form>

        <form id="purchase-form" class="panel form-panel">
          <div class="section-head">
            <div>
              <span class="eyebrow">Compra</span>
              <h2>Entrada por fornecedor</h2>
            </div>
          </div>
          <div class="form-grid">
            <label class="span-2">Fornecedor
              <select name="supplierId" required>
                <option value="">Selecione</option>
                ${state.suppliers.map((supplier) => `<option value="${supplier.id}">${supplier.name}</option>`).join("")}
              </select>
            </label>
            <label class="span-2">Produto
              <select name="productId" required>
                <option value="">Selecione</option>
                ${state.products
                  .filter((product) => product.active !== false)
                  .map((product) => `<option value="${product.id}">${product.name} · ${product.stock} ${product.unit || "un"}</option>`)
                  .join("")}
              </select>
            </label>
            <label>Quantidade
              <input name="qty" type="number" min="1" required />
            </label>
            <label>Custo unitario
              <input name="unitCost" type="number" min="0" step="0.01" required />
            </label>
            <label class="span-2">Pagamento
              <select name="payment">
                <option>Pix</option>
                <option>Dinheiro</option>
                <option>Cartao</option>
                <option>Boleto</option>
                <option>Transferencia</option>
              </select>
            </label>
          </div>
          <button class="button primary wide" type="submit">Registrar compra</button>
        </form>
      </div>

      <section class="panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Historico</span>
            <h2>Fornecedores e compras</h2>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Fornecedor</th><th>Contato</th><th>CNPJ</th><th>Telefone</th></tr></thead>
            <tbody>
              ${state.suppliers
                .map(
                  (supplier) => `
                    <tr>
                      <td>${supplier.name}</td>
                      <td>${supplier.contact || "Nao informado"}</td>
                      <td>${supplier.document || "Nao informado"}</td>
                      <td>${supplier.phone || "Sem telefone"}</td>
                    </tr>
                  `
                )
                .join("")}
            </tbody>
          </table>
        </div>

        <div class="section-head compact-head">
          <div>
            <span class="eyebrow">Compras recentes</span>
            <h2>Entradas de fornecedor</h2>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Data</th><th>Fornecedor</th><th>Produto</th><th>Qtd.</th><th>Total</th><th>Pagamento</th></tr></thead>
            <tbody>
              ${state.purchases
                .slice()
                .sort(byDateDesc)
                .map(
                  (purchase) => `
                    <tr>
                      <td>${shortDate(purchase.date)}</td>
                      <td>${supplierName(state, purchase.supplierId)}</td>
                      <td>${productName(state, purchase.productId)}</td>
                      <td>${purchase.qty}</td>
                      <td>${money(purchase.total)}</td>
                      <td>${purchase.payment}</td>
                    </tr>
                  `
                )
                .join("")}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;
}


/* assets/js/views/customersView.js */

let customerQuery = "";

function documentLabel(customer) {
  if (customer.documentType === "cpf") return `CPF ${customer.document || ""}`;
  if (customer.documentType === "cnpj") return `CNPJ ${customer.document || ""}`;
  return "Nao informado";
}

function wireCustomers() {
  const form = document.getElementById("customer-form");
  const search = document.getElementById("customer-search");
  const docType = form?.querySelector('[name="documentType"]');
  const docInput = form?.querySelector('[name="document"]');

  const syncDocument = () => {
    const disabled = docType?.value === "nao_informado";
    if (docInput) {
      docInput.disabled = disabled;
      docInput.placeholder = disabled ? "Nao informado" : docType?.value === "cnpj" ? "00.000.000/0000-00" : "000.000.000-00";
      if (disabled) docInput.value = "";
    }
  };
  docType?.addEventListener("change", syncDocument);
  syncDocument();

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = formData(form);
    updateState((state) => {
      state.customers.unshift({
        id: createId("cus"),
        name: data.name,
        phone: data.phone,
        documentType: data.documentType,
        document: data.documentType === "nao_informado" ? "" : data.document,
        city: data.city,
        notes: data.notes,
      });
    });
    toast("Cliente cadastrado.");
    form.reset();
    syncDocument();
  });

  search?.addEventListener("input", (event) => {
    customerQuery = event.target.value;
    window.dispatchEvent(new CustomEvent("state:changed"));
  });
}

function renderCustomers() {
  const state = loadState();
  const customers = state.customers.filter((customer) =>
    normalize(`${customer.name} ${customer.phone} ${customer.document} ${customer.documentType} ${customer.city}`).includes(
      normalize(customerQuery)
    )
  );
  const showReceivables = hasPlanFeature(state, "receivables");
  queueMicrotask(wireCustomers);

  return `
    <div class="split-layout">
      <form id="customer-form" class="panel form-panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Relacionamento</span>
            <h2>Novo cliente</h2>
          </div>
        </div>
        <div class="form-grid">
          <label class="span-2">Nome
            <input name="name" required placeholder="Cliente ou empresa" />
          </label>
          <label>Telefone
            <input name="phone" placeholder="(00) 00000-0000" />
          </label>
          <label>Documento
            <select name="documentType">
              <option value="cpf">CPF</option>
              <option value="cnpj">CNPJ</option>
              <option value="nao_informado">Nao informado</option>
            </select>
          </label>
          <label>Numero
            <input name="document" placeholder="000.000.000-00" />
          </label>
          <label class="span-2">Cidade
            <input name="city" placeholder="Cidade" />
          </label>
          <label class="span-2">Observacoes
            <textarea name="notes" rows="3" placeholder="Preferencias, historico, combinados..."></textarea>
          </label>
        </div>
        <button class="button primary wide" type="submit">Salvar cliente</button>
      </form>

      <section class="panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Clientes</span>
            <h2>Consulta de clientes</h2>
          </div>
        </div>
        <input class="search-input table-search" id="customer-search" placeholder="Buscar por nome, CPF ou CNPJ" value="${customerQuery}" />
        <div class="table-wrap">
          <table>
            <thead><tr><th>Nome</th><th>Documento</th><th>Telefone</th><th>Cidade</th><th>Compras</th><th>Total</th>${showReceivables ? "<th>A receber</th>" : ""}</tr></thead>
            <tbody>
              ${customers
                .map((customer) => {
                  const purchases = state.sales.filter((sale) => sale.customerId === customer.id).sort(byDateDesc);
                  const total = purchases.reduce((sum, sale) => sum + sale.total, 0);
                  const pending = (state.accountsReceivable || [])
                    .filter((item) => item.customerId === customer.id && item.status === "open")
                    .reduce((sum, item) => sum + Number(item.amount), 0);
                  return `
                    <tr>
                      <td><strong>${customer.name}</strong><br><small>${customer.notes || "Sem observacoes"}</small></td>
                      <td>${documentLabel(customer)}</td>
                      <td>${customer.phone || "Sem telefone"}</td>
                      <td>${customer.city || "Nao informada"}</td>
                      <td>${purchases.length}${purchases[0] ? `<br><small>Ultima: ${shortDate(purchases[0].date)}</small>` : ""}</td>
                      <td>${money(total)}</td>
                      ${showReceivables ? `<td><span class="badge ${pending > 0 ? "warning" : "success"}">${money(pending)}</span></td>` : ""}
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;
}


/* assets/js/views/settingsView.js */

let settingsEditing = false;

function wireSettings() {
  document.querySelector("[data-edit-settings]")?.addEventListener("click", () => {
    settingsEditing = true;
    window.dispatchEvent(new CustomEvent("state:changed"));
  });

  document.getElementById("settings-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = formData(event.currentTarget);
    updateState((state) => {
      state.settings.companyName = data.companyName;
      state.settings.ownerName = data.ownerName;
      state.settings.currency = data.currency;
      state.settings.theme = data.theme;
      state.settings.pixKey = data.pixKey;
      state.settings.cancellationPassword = data.cancellationPassword || "1234";
      addAudit(state, "Ajustes atualizados", "Dados da empresa");
    });
    applyTheme(data.theme);
    settingsEditing = false;
    toast("Ajustes salvos.");
  });

  document.querySelector("[data-theme-preview]")?.addEventListener("change", (event) => {
    applyTheme(event.target.value);
  });

  document.querySelectorAll("[data-select-plan]").forEach((button) => {
    button.addEventListener("click", () => {
      updateState((state) => {
        state.settings.plan = button.dataset.selectPlan;
        addAudit(state, "Plano alterado", planRules[state.settings.plan]?.label || state.settings.plan);
      });
      toast("Plano atualizado para teste.");
    });
  });

  document.querySelector("[data-export]")?.addEventListener("click", exportState);
  document.querySelector("[data-reset]")?.addEventListener("click", () => {
    resetState();
    settingsEditing = false;
    toast("Dados de exemplo restaurados.", "warning");
  });

  document.getElementById("employee-form")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = formData(event.currentTarget);
    const state = loadState();
    const exists = state.users.some((item) => item.email.toLowerCase() === data.email.toLowerCase());
    if (exists) {
      toast("Este e-mail ja esta cadastrado.", "danger");
      return;
    }
    if (!hasPlanFeature(state, "team")) {
      toast("Cadastro de funcionarios esta disponivel no Plano Profissional.", "danger");
      return;
    }
    if (state.users.length >= planLimit(state, "maxUsers")) {
      toast(`Seu plano permite ate ${planLimit(state, "maxUsers")} usuario(s).`, "danger");
      return;
    }

    updateState((draft) => {
      const current = draft.users.find((item) => item.id === draft.session);
      if (!canManageTeam(current)) return;
      draft.users.push({
        id: createId("usr"),
        name: data.name,
        email: data.email,
        password: data.password,
        companyId: draft.settings.companyId,
        company: draft.settings.companyName,
        role: data.role,
        active: true,
      });
      addAudit(draft, "Funcionario cadastrado", `${data.name} - ${roleLabel(data.role)}`);
    });

    toast("Funcionario cadastrado.");
    event.currentTarget.reset();
  });

  document.querySelectorAll("[data-team-role]").forEach((select) => {
    select.addEventListener("change", () => {
      updateState((state) => {
        const current = state.users.find((item) => item.id === state.session);
        if (!canManageTeam(current)) return;
        const user = state.users.find((item) => item.id === select.dataset.teamRole);
        if (!user || user.id === current.id) return;
        user.role = select.value;
        addAudit(state, "Permissao alterada", `${user.name} - ${roleLabel(user.role)}`);
      });
      toast("Permissao atualizada.");
    });
  });

  document.querySelectorAll("[data-toggle-user]").forEach((button) => {
    button.addEventListener("click", () => {
      updateState((state) => {
        const current = state.users.find((item) => item.id === state.session);
        if (!canManageTeam(current)) return;
        const user = state.users.find((item) => item.id === button.dataset.toggleUser);
        if (!user || user.id === current.id) return;
        user.active = user.active === false;
        addAudit(state, user.active ? "Usuario ativado" : "Usuario bloqueado", user.name, user.active ? "success" : "warning");
      });
      toast("Usuario atualizado.");
    });
  });
}

function roleHelp() {
  return `
    <div class="cards-grid">
      <article class="mini-card">
        <strong>Dono</strong>
        <span>Acesso total ao sistema, ajustes, equipe, caixa, relatorios e dados sensiveis.</span>
      </article>
      <article class="mini-card">
        <strong>Gerente</strong>
        <span>Opera produtos, vendas, estoque, caixa, relatorios, clientes e fornecedores.</span>
      </article>
      <article class="mini-card">
        <strong>Caixa</strong>
        <span>Faz vendas, consulta produtos e clientes. Nao ve relatorios, caixa geral ou ajustes.</span>
      </article>
    </div>
  `;
}

function planPanel(state) {
  const activePlan = currentPlan(state);
  const planFeatures = {
    starter: ["1 usuario", "300 produtos", "Vendas, estoque e caixa simples", "Leitor de codigo"],
    professional: ["3 usuarios", "3.000 produtos", "Fiado e contas a receber", "Relatorios e fornecedores", "Importacao de planilha"],
    premium: ["10 usuarios", "10.000 produtos", "Auditoria completa", "Suporte prioritario", "Operacao mais profissional"],
  };

  return `
    <section class="panel">
      <div class="section-head">
        <div>
          <span class="eyebrow">Assinatura</span>
          <h2>Planos do ESTOQ</h2>
        </div>
        <span class="badge success">Atual: ${planRules[activePlan].label}</span>
      </div>
      <div class="cards-grid">
        ${Object.entries(planRules)
          .map(
            ([key, plan]) => `
              <article class="mini-card plan-card ${key === activePlan ? "active-plan" : ""}">
                <span class="eyebrow">${plan.tagline}</span>
                <strong>${plan.label}</strong>
                <b>${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(planPrice(key))}/mes</b>
                <small>${planFeatures[key].join(" - ")}</small>
                <button class="button ${key === activePlan ? "ghost" : "soft"} wide" type="button" data-select-plan="${key}">
                  ${key === activePlan ? "Plano atual" : "Testar plano"}
                </button>
              </article>
            `
          )
          .join("")}
      </div>
      <div class="info-box">
        <strong>Como funciona</strong>
        <p>O ESTOQ continua sendo um unico SaaS. O plano pertence a empresa e libera limites e recursos diferentes.</p>
      </div>
    </section>
  `;
}

function teamPanel(state, user) {
  if (!canManageTeam(user)) return "";
  const teamEnabled = hasPlanFeature(state, "team");

  return `
    <section class="panel">
      <div class="section-head">
        <div>
          <span class="eyebrow">Equipe</span>
          <h2>Funcionarios e permissoes</h2>
        </div>
      </div>
      ${roleHelp()}
      ${
        teamEnabled
          ? `<form id="employee-form" class="form-grid compact-head">
              <label>Nome do funcionario
                <input name="name" required placeholder="Ex: Joao do caixa" />
              </label>
              <label>E-mail de acesso
                <input name="email" type="email" required placeholder="funcionario@loja.com" />
              </label>
              <label>Senha provisoria
                <input name="password" type="password" required minlength="6" placeholder="Minimo 6 caracteres" />
              </label>
              <label>Cargo
                <select name="role">
                  <option value="cashier">Caixa</option>
                  <option value="manager">Gerente</option>
                </select>
              </label>
              <button class="button primary wide span-2" type="submit">Cadastrar funcionario</button>
              <small class="muted span-2">Limite do plano: ${state.users.length}/${planLimit(state, "maxUsers")} usuarios.</small>
            </form>`
          : `<div class="info-box">
              <strong>Equipe liberada no Plano Profissional</strong>
              <p>No Plano Inicial, apenas o dono usa o sistema. Para cadastrar gerente e caixa, use o Plano Profissional.</p>
            </div>`
      }

      <div class="section-head compact-head">
        <div>
          <span class="eyebrow">Acessos</span>
          <h2>Usuarios cadastrados</h2>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Nome</th><th>E-mail</th><th>Cargo</th><th>Status</th><th>Acao</th></tr></thead>
          <tbody>
            ${state.users
              .map(
                (member) => `
                  <tr>
                    <td>${member.name}</td>
                    <td>${member.email}</td>
                    <td>
                      ${
                        member.id === user.id
                          ? roleLabel(member.role)
                          : `<select data-team-role="${member.id}">
                              <option value="owner" ${member.role === "owner" ? "selected" : ""}>Dono</option>
                              <option value="manager" ${member.role === "manager" ? "selected" : ""}>Gerente</option>
                              <option value="cashier" ${member.role === "cashier" || member.role === "operator" ? "selected" : ""}>Caixa</option>
                            </select>`
                      }
                    </td>
                    <td><span class="badge ${member.active === false ? "warning" : "success"}">${member.active === false ? "bloqueado" : "ativo"}</span></td>
                    <td>
                      ${
                        member.id === user.id
                          ? '<span class="muted">Voce</span>'
                          : `<button class="button ghost" type="button" data-toggle-user="${member.id}">${member.active === false ? "Ativar" : "Bloquear"}</button>`
                      }
                    </td>
                  </tr>
                `
              )
              .join("")}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

function renderSettings() {
  const state = loadState();
  const disabled = settingsEditing ? "" : "disabled";
  const user = state.users.find((item) => item.id === state.session) || state.users[0];
  queueMicrotask(wireSettings);

  return `
    <div class="split-layout">
      <form id="settings-form" class="panel form-panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Dados da empresa</span>
            <h2>Conta e preferencias</h2>
          </div>
        </div>
        <div class="form-grid">
          <label class="span-2">Nome da empresa
            <input name="companyName" required value="${state.settings.companyName}" ${disabled} />
          </label>
          <label class="span-2">Responsavel
            <input name="ownerName" required value="${state.settings.ownerName}" ${disabled} />
          </label>
          <label>Moeda
            <select name="currency" ${disabled}>
              <option value="BRL" ${state.settings.currency === "BRL" ? "selected" : ""}>Real brasileiro</option>
              <option value="USD" ${state.settings.currency === "USD" ? "selected" : ""}>Dolar</option>
              <option value="EUR" ${state.settings.currency === "EUR" ? "selected" : ""}>Euro</option>
            </select>
          </label>
          <label>Modo
            <select name="theme" data-theme-preview ${disabled}>
              <option value="light" ${state.settings.theme === "light" ? "selected" : ""}>Claro</option>
              <option value="dark" ${state.settings.theme === "dark" ? "selected" : ""}>Escuro</option>
            </select>
          </label>
          <label class="span-2">Chave Pix
            <input name="pixKey" value="${state.settings.pixKey || ""}" placeholder="email, CPF/CNPJ ou chave aleatoria" ${disabled} />
          </label>
          <label class="span-2">Senha para cancelar ou estornar venda
            <input name="cancellationPassword" type="password" value="${state.settings.cancellationPassword || "1234"}" ${disabled} />
          </label>
        </div>
        <div class="form-actions">
          ${
            settingsEditing
              ? '<button class="button primary" type="submit">Salvar ajustes</button>'
              : '<button class="button soft" type="button" data-edit-settings>Alterar dados</button>'
          }
        </div>
      </form>

      ${planPanel(state)}

      ${teamPanel(state, user)}

      <section class="panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Backup</span>
            <h2>Dados do sistema</h2>
          </div>
        </div>
        <div class="settings-actions">
          <button class="button soft" data-export>Exportar backup JSON</button>
          <button class="button ghost danger-text" data-reset>Restaurar dados de exemplo</button>
        </div>
        <div class="info-box">
          <strong>MVP local</strong>
          <p>Os dados ficam salvos neste navegador. A estrutura esta preparada para trocar o armazenamento por uma API quando o produto evoluir.</p>
        </div>
      </section>

      <section class="panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Auditoria</span>
            <h2>Atividades recentes</h2>
          </div>
        </div>
        <div class="list-stack">
          ${
            state.auditLogs.length
              ? state.auditLogs
                  .slice()
                  .sort(byDateDesc)
                  .slice(0, 8)
                  .map(
                    (log) => `
                      <div class="list-row">
                        <div>
                          <strong>${log.action}</strong>
                          <small>${shortDate(log.date)} - ${log.userName} - ${log.detail}</small>
                        </div>
                        <span class="badge ${log.tone === "warning" ? "warning" : "success"}">${roleLabel(log.role)}</span>
                      </div>
                    `
                  )
                  .join("")
              : '<p class="empty-state">Nenhuma atividade registrada ainda.</p>'
          }
        </div>
      </section>
    </div>
  `;
}


/* assets/js/router.js */

const viewMap = {
  "/dashboard": renderDashboard,
  "/products": renderProducts,
  "/sale": renderSale,
  "/inventory": renderInventory,
  "/cash": renderCash,
  "/reports": renderReports,
  "/suppliers": renderSuppliers,
  "/customers": renderCustomers,
  "/settings": renderSettings,
};

const authRoutes = ["/login", "/register"];

function navigate(path) {
  history.pushState({}, "", `#${path}`);
  renderApp();
}

function currentPath() {
  return (location.hash.replace("#", "") || "/dashboard").split("?")[0];
}

function routeLink(route, active) {
  return `
    <button class="nav-link ${active ? "active" : ""}" data-route="${route.path}">
      ${icon(route.icon)}
      <span>${route.label}</span>
    </button>
  `;
}

function allowedRoutes(user) {
  return routes.filter((route) => {
    if (!canAccess(user?.role || "cashier", route.path)) return false;
    if (route.path === "/reports" && !hasPlanFeature(undefined, "reports")) return false;
    if (route.path === "/suppliers" && !hasPlanFeature(undefined, "suppliers")) return false;
    return true;
  });
}

function appShell(user, path, content) {
  const navRoutes = allowedRoutes(user);
  return `
    <div class="app-shell">
      <aside class="sidebar">
        <div class="brand">
          <img class="brand-logo brand-logo-icon" src="./assets/img/estoq-app-icon.svg" alt="ESTOQ" />
          <div>
          <strong>ESTOQ</strong>
            <span>${user.company}</span>
          </div>
        </div>
        <nav class="side-nav">
          ${navRoutes.map((route) => routeLink(route, route.path === path)).join("")}
        </nav>
        <button class="logout-button" data-logout>${icon("logout")} Sair</button>
      </aside>
      <div class="main-area">
        <header class="topbar">
          <div>
            <span class="eyebrow">Gestao simples para vender melhor</span>
            <h1>${routes.find((route) => route.path === path)?.label || "ESTOQ"}</h1>
          </div>
          <div class="profile-pill">
            <span>${user.name.split(" ").map((part) => part[0]).slice(0, 2).join("")}</span>
            <div>
              <strong>${user.name}</strong>
              <small>${roleLabel(user.role)} · ${user.company}</small>
            </div>
          </div>
        </header>
        <main class="content">${content}</main>
      </div>
      <nav class="bottom-nav">
        ${navRoutes.map((route) => routeLink(route, route.path === path)).join("")}
      </nav>
    </div>
  `;
}

function wireShell() {
  document.querySelectorAll("[data-route]").forEach((button) => {
    button.addEventListener("click", () => navigate(button.dataset.route));
  });

  document.querySelector("[data-logout]")?.addEventListener("click", () => {
    logout();
    navigate("/login");
  });
}

function renderApp() {
  const app = document.getElementById("app");
  let path = currentPath();
  const user = currentUser();
  applyTheme();

  if (!user && !authRoutes.includes(path)) {
    path = "/login";
    history.replaceState({}, "", "#/login");
  }

  if (user && authRoutes.includes(path)) {
    path = "/dashboard";
    history.replaceState({}, "", "#/dashboard");
  }

  if (user && !canAccess(user.role, path)) {
    path = "/dashboard";
    history.replaceState({}, "", "#/dashboard");
  }

  const lockedByPlan =
    (path === "/reports" && !hasPlanFeature(undefined, "reports")) ||
    (path === "/suppliers" && !hasPlanFeature(undefined, "suppliers"));

  if (user && lockedByPlan) {
    path = user.role === "owner" ? "/settings" : "/dashboard";
    history.replaceState({}, "", `#${path}`);
  }

  if (authRoutes.includes(path)) {
    app.innerHTML = renderAuth(path);
    return;
  }

  const view = viewMap[path] || renderDashboard;
  app.innerHTML = appShell(user, path, view());
  wireShell();
}

window.addEventListener("popstate", renderApp);
window.addEventListener("state:changed", renderApp);


/* assets/js/main.js */

applyTheme();
renderApp();


})();
