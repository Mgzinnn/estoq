import { loadState } from "../store.js";
import { icon } from "../icons.js";
import { syncStockMovementsFromSupabase } from "../inventoryApi.js";
import { syncProductsFromSupabase } from "../productsApi.js";
import { syncFinanceFromSupabase, syncSalesFromSupabase } from "../salesApi.js";
import { byDateDesc, customerName, daysUntilDate, displayMoney, escapeHtml, hasPermission, hasPlanFeature, isToday, localDateKey, productName, productValidity, shortDate, toast } from "../utils.js";
import { updateState } from "../store.js";

const dashboardMessages = [
  "Bíblica: Entregue seus planos ao Senhor e avance com sabedoria hoje.",
  "Motivacional: Pequenas vendas bem registradas constroem uma empresa forte.",
  "Financeira: Lucro bom nasce de estoque certo, caixa claro e decisão rápida.",
  "Bíblica: Seja fiel no pouco, cuide bem do que está em suas mãos.",
  "Motivacional: O movimento de hoje vira o crescimento de amanhã.",
  "Financeira: Dinheiro parado em estoque errado também custa caro.",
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

function quickAction(route, title, helper, iconName, tone = "") {
  return `
    <button class="quick-action ${tone}" type="button" data-route="${route}">
      ${icon(iconName, 22)}
      <span>
        <strong>${title}</strong>
        <small>${helper}</small>
      </span>
    </button>
  `;
}

function setupStep({ title, helper, route, action, done }) {
  return `
    <article class="setup-step ${done ? "done" : ""}">
      <div class="setup-step-status">${done ? "OK" : "!"}</div>
      <div>
        <strong>${title}</strong>
        <small>${helper}</small>
      </div>
      <button class="button ${done ? "ghost" : "soft"}" type="button" data-route="${route}">${action}</button>
    </article>
  `;
}

function onboardingPanel(state, user) {
  if (state.settings.onboardingDismissed || user?.role !== "owner") return "";

  const companyDone = Boolean(state.settings.companyName && state.settings.ownerName);
  const productDone = state.products.some((product) => product.active !== false);
  const stockDone = state.stockMovements.some((movement) => movement.type === "entrada") || state.products.some((product) => Number(product.stock || 0) > 0);
  const teamDone = state.users.some((member) => member.companyId === state.settings.companyId && member.role !== "owner" && member.active !== false);
  const saleDone = state.sales.some(validSale);
  const steps = [
    { title: "Dados da empresa", helper: "Confirme nome, responsável e preferências.", route: "/settings", action: "Ajustar", done: companyDone },
    { title: "Primeiro produto", helper: "Cadastre produtos com preço, estoque mínimo e código.", route: "/products", action: "Cadastrar", done: productDone },
    { title: "Entrada de estoque", helper: "Informe a quantidade inicial para vender com segurança.", route: "/inventory", action: "Entrada", done: stockDone },
    { title: "Equipe", helper: "Cadastre gerente, caixa ou vendedor com permissão correta.", route: "/settings", action: "Adicionar", done: teamDone },
    { title: "Venda teste", helper: "Registre uma venda simples e confira caixa e estoque.", route: "/sale", action: "Vender", done: saleDone },
  ];
  const completed = steps.filter((step) => step.done).length;
  const progress = Math.round((completed / steps.length) * 100);

  return `
    <section class="onboarding-panel">
      <div class="onboarding-head">
        <div>
          <span class="eyebrow">Primeiros passos</span>
          <h2>Deixe sua loja pronta para vender</h2>
          <p>${completed} de ${steps.length} passos concluídos. Siga essa ordem para configurar sem complicação.</p>
        </div>
        <button class="button ghost" type="button" data-dismiss-onboarding>Ocultar guia</button>
      </div>
      <div class="setup-progress" aria-label="Progresso do onboarding">
        <span style="width:${progress}%"></span>
      </div>
      <div class="setup-steps">
        ${steps.map(setupStep).join("")}
      </div>
    </section>
  `;
}

function validSale(sale) {
  return !["canceled", "refunded"].includes(sale.status);
}

function salesChart(sales, hideValues) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = new Date();
    date.setDate(date.getDate() - (6 - index));
    return localDateKey(date);
  });
  const totals = days.map((day) =>
    sales
      .filter((sale) => localDateKey(sale.date) === day)
      .reduce((sum, sale) => sum + Number(sale.total), 0)
  );
  const max = Math.max(...totals, 1);
  const weekTotal = totals.reduce((sum, total) => sum + total, 0);
  const bestDay = totals.reduce((best, total, index) => (total > best.total ? { total, index } : best), { total: 0, index: 0 });

  return `
    <div class="chart-card modern-chart-card">
      <div class="section-head">
        <div>
          <span class="eyebrow">Últimos 7 dias</span>
          <h2>Vendas</h2>
        </div>
        ${icon("chart")}
      </div>
      <div class="chart-summary">
        <strong>${displayMoney(weekTotal, hideValues)}</strong>
        <span>Melhor dia: ${days[bestDay.index].slice(5).replace("-", "/")}</span>
      </div>
      <div class="bar-chart">
        ${totals
          .map(
            (total, index) => `
              <div class="bar-column">
                <span style="height:${Math.max(12, (total / max) * 100)}%" title="${displayMoney(total, hideValues)}"></span>
                <small>${days[index].slice(5).replace("-", "/")}</small>
              </div>
            `
          )
          .join("")}
      </div>
    </div>
  `;
}

function recentMovementCards(state, recent) {
  const cards = recent
    .map(
      (item) => `
        <div class="ledger-row dashboard-ledger-row">
          <div class="ledger-main">
            <strong>${productName(state, item.productId)}</strong>
            <small>${shortDate(item.date)} - ${escapeHtml(item.reason)}</small>
          </div>
          <div class="ledger-meta">
            <span class="badge ${item.type === "entrada" ? "success" : "warning"}">${item.type}</span>
            <b>${item.qty} un.</b>
          </div>
        </div>
      `
    )
    .join("");

  return cards || '<div class="empty-state compact-empty">Nenhuma movimentação registrada ainda.</div>';
}

function saleItemQty(item) {
  return Number(item?.qty ?? item?.quantity ?? 0);
}

function productSalesInPeriod(sales, productId, days) {
  const since = new Date();
  since.setHours(0, 0, 0, 0);
  since.setDate(since.getDate() - days);

  return sales
    .filter((sale) => new Date(sale.date) >= since)
    .flatMap((sale) => sale.items || [])
    .filter((item) => item.productId === productId)
    .reduce((sum, item) => sum + saleItemQty(item), 0);
}

function shoppingListPanel(state, sales) {
  const activeProducts = state.products.filter((product) => product.active !== false);
  const suggestions = activeProducts
    .map((product) => {
      const stock = Number(product.stock || 0);
      const minStock = Number(product.minStock || 0);
      const sold30 = productSalesInPeriod(sales, product.id, 30);
      const avgDaily = sold30 / 30;
      const projectedNeed = Math.ceil(avgDaily * 14);
      const missingForMin = Math.max(0, minStock - stock);
      const missingForDemand = Math.max(0, projectedNeed - stock);
      const suggestedQty = Math.max(missingForMin, missingForDemand);
      const daysLeft = avgDaily > 0 ? Math.floor(stock / avgDaily) : null;
      const validity = productValidity(product);

      if (suggestedQty <= 0 && !(validity.days !== null && validity.days <= 30)) return null;

      const reasons = [];
      if (missingForMin > 0) reasons.push("abaixo do estoque minimo");
      if (missingForDemand > 0) reasons.push(`vende cerca de ${avgDaily.toFixed(1)} por dia`);
      if (daysLeft !== null && daysLeft <= 14) reasons.push(`pode acabar em ${daysLeft} dia(s)`);
      if (validity.days !== null && validity.days <= 30) reasons.push(validity.label.toLowerCase());

      return {
        product,
        suggestedQty: Math.max(1, suggestedQty),
        priority: missingForMin > 0 || (daysLeft !== null && daysLeft <= 7) ? 3 : 2,
        reasons: reasons.length ? reasons.join(", ") : "acompanhar reposicao",
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.priority - a.priority || b.suggestedQty - a.suggestedQty)
    .slice(0, 6);

  return `
    <section class="panel smart-panel">
      <div class="section-head">
        <div>
          <span class="eyebrow">Compra inteligente</span>
          <h2>Lista de compras sugerida</h2>
          <small class="muted">Baseada em estoque minimo, vendas recentes e validade dos produtos.</small>
        </div>
        <button class="button soft compact-button" type="button" data-route="/suppliers">Fornecedores</button>
      </div>
      <div class="smart-list">
        ${
          suggestions.length
            ? suggestions
                .map(
                  ({ product, suggestedQty, reasons }) => `
                    <article class="smart-row">
                      <div>
                        <strong>${escapeHtml(product.name)}</strong>
                        <small>${escapeHtml(reasons)}</small>
                      </div>
                      <span class="badge warning">Comprar ${suggestedQty} ${escapeHtml(product.unit || "un")}</span>
                    </article>
                  `
                )
                .join("")
            : '<p class="empty-state compact-empty">Nenhuma compra urgente sugerida agora.</p>'
        }
      </div>
    </section>
  `;
}

function storeHealthPanel(state, sales, lowStock, openReceivables, hideValues) {
  const activeProducts = state.products.filter((product) => product.active !== false);
  const todayTotal = sales.filter((sale) => isToday(sale.date)).reduce((sum, sale) => sum + Number(sale.total), 0);
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const yesterdayKey = localDateKey(yesterday);
  const yesterdayTotal = sales
    .filter((sale) => localDateKey(sale.date) === yesterdayKey)
    .reduce((sum, sale) => sum + Number(sale.total), 0);
  const nearExpiry = activeProducts.filter((product) => {
    const days = daysUntilDate(product.expirationDate);
    return days !== null && days >= 0 && days <= 30;
  });
  const staleProducts = activeProducts.filter((product) => productSalesInPeriod(sales, product.id, 60) <= 0);
  const stockValue = activeProducts.reduce((sum, product) => sum + Number(product.stock || 0) * Number(product.cost || 0), 0);
  const trendText =
    todayTotal > yesterdayTotal
      ? "Hoje esta acima de ontem"
      : todayTotal < yesterdayTotal
        ? "Hoje esta abaixo de ontem"
        : "Hoje esta no mesmo ritmo";

  const cards = [
    { label: "Estoque baixo", value: lowStock.length, helper: "produtos pedindo reposicao", tone: lowStock.length ? "warning" : "success" },
    { label: "Validade", value: nearExpiry.length, helper: "itens vencendo em ate 30 dias", tone: nearExpiry.length ? "warning" : "success" },
    { label: "Parados", value: staleProducts.length, helper: "sem venda nos ultimos 60 dias", tone: staleProducts.length ? "warning" : "success" },
    { label: "A receber", value: openReceivables.length, helper: `${displayMoney(openReceivables.reduce((sum, item) => sum + Number(item.amount), 0), hideValues)} pendente`, tone: openReceivables.length ? "warning" : "success" },
    { label: "Capital em estoque", value: displayMoney(stockValue, hideValues), helper: trendText, tone: "info" },
  ];

  return `
    <section class="panel smart-panel">
      <div class="section-head">
        <div>
          <span class="eyebrow">Diagnostico</span>
          <h2>Saude da loja</h2>
          <small class="muted">Um resumo rapido para saber onde olhar primeiro.</small>
        </div>
      </div>
      <div class="health-grid">
        ${cards
          .map(
            (card) => `
              <article class="health-card ${card.tone}">
                <span>${card.label}</span>
                <strong>${card.value}</strong>
                <small>${card.helper}</small>
              </article>
            `
          )
          .join("")}
      </div>
    </section>
  `;
}

function wireDashboard() {
  document.querySelector("[data-dismiss-onboarding]")?.addEventListener("click", () => {
    updateState((state) => {
      state.settings.onboardingDismissed = true;
    });
    toast("Guia inicial ocultado.");
  });

  document.querySelector("[data-toggle-values]")?.addEventListener("click", () => {
    const state = loadState();
    const user = state.users.find((item) => item.id === state.session);
    if (!hasPermission(user, "viewFinancialValues")) {
      toast(`${user?.role === "seller" ? "Vendedor" : "Caixa"} não tem permissão para visualizar valores financeiros.`, "danger");
      return;
    }
    updateState((state) => {
      state.settings.hideValues = !state.settings.hideValues;
    });
    toast("Visualização de valores atualizada.");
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

  document.querySelector("[data-refresh-dashboard]")?.addEventListener("click", async () => {
    const button = document.querySelector("[data-refresh-dashboard]");
    const originalHtml = button.innerHTML;
    button.disabled = true;
    button.textContent = "Atualizando...";

    const results = await Promise.all([
      syncProductsFromSupabase({ force: true }),
      syncStockMovementsFromSupabase({ force: true }),
      syncSalesFromSupabase({ force: true }),
      syncFinanceFromSupabase({ force: true }),
    ]);

    button.disabled = false;
    button.innerHTML = originalHtml;

    const error = results.find((result) => result && result.ok === false);
    if (error) {
      toast(error.message || "Não foi possível atualizar o dashboard.", "danger");
      return;
    }

    toast("Dashboard atualizado.");
    window.dispatchEvent(new CustomEvent("state:changed"));
  });
}

export function renderDashboard() {
  const state = loadState();
  const user = state.users.find((item) => item.id === state.session);
  const canViewValues = hasPermission(user, "viewFinancialValues");
  const canManageProducts = hasPermission(user, "manageProducts");
  const canManageStock = hasPermission(user, "manageStock");
  const canManageCash = hasPermission(user, "manageCash");
  const canCreateSale = hasPermission(user, "createSale");
  const hideValues = Boolean(state.settings.hideValues || !canViewValues);
  const sales = state.sales
    .filter(validSale)
    .filter((sale) => canViewValues || !sale.sellerId || sale.sellerId === user?.id);
  const todaySales = sales.filter((sale) => isToday(sale.date));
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
  const recentSales = sales.slice().sort(byDateDesc).slice(0, 3);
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
          <button class="button soft" type="button" data-refresh-dashboard>${icon("swap")} Atualizar</button>
        </div>
    </section>

      ${onboardingPanel(state, user)}

      <section class="metrics-grid">
        ${metric("Vendas de hoje", displayMoney(todaySales.reduce((sum, sale) => sum + sale.total, 0), hideValues), `${todaySales.length} vendas registradas`, "green")}
        ${metric("Saldo do dia", displayMoney(todayIncome - todayExpense, hideValues), `${displayMoney(todayIncome, hideValues)} entrando`, "")}
        ${metric("Estoque baixo", lowStock.length, "Produtos pedindo reposição", "amber")}
        ${showReceivables ? metric("A receber", displayMoney(receivableTotal, hideValues), `${openReceivables.length} vendas fiado`, "") : metric("Produtos ativos", state.products.length, "Catálogo organizado", "")}
      </section>

      <section class="quick-actions-grid" aria-label="Atalhos principais">
        ${canCreateSale ? quickAction("/sale", "Vender", "Abrir caixa de venda", "cart", "primary") : quickAction("/customers", "Atender cliente", "Consultar e cadastrar clientes", "users", "primary")}
        ${quickAction("/products", canManageProducts ? "Produto" : "Produtos", canManageProducts ? "Cadastrar ou consultar" : "Consultar catálogo", canManageProducts ? "plus" : "box")}
        ${canManageStock ? quickAction("/inventory", "Estoque", "Entrada, saída e alertas", "swap") : quickAction("/customers", "Clientes", "Cadastro e consulta", "users")}
        ${canManageCash ? quickAction("/cash", "Caixa", "Entradas, saídas e saldo", "cash") : canCreateSale ? quickAction("/sale", "Nova venda", "Atendimento rápido", "plus") : quickAction("/products", "Catálogo", "Consultar produtos", "box")}
      </section>

      <section class="smart-dashboard-grid">
        ${storeHealthPanel(state, sales, lowStock, openReceivables, hideValues)}
        ${shoppingListPanel(state, sales)}
      </section>

      <section class="dashboard-columns">
        ${salesChart(sales, hideValues)}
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
                            <strong>${escapeHtml(product.name)}</strong>
                            <small>${escapeHtml(product.category)} - mínimo ${product.minStock}</small>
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
        <div class="ledger-list dashboard-ledger-list">
          ${recentMovementCards(state, recent)}
        </div>
      </section>

      <section class="panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Últimas vendas</span>
            <h2>Clientes atendidos</h2>
          </div>
        </div>
        <div class="cards-grid">
          ${
            recentSales.length
              ? recentSales
                  .map(
                    (sale) => `
                      <article class="mini-card">
                        <strong>${customerName(state, sale.customerId)}</strong>
                        <span>${shortDate(sale.date)} - ${escapeHtml(sale.payment)}</span>
                        <b>${displayMoney(sale.total, hideValues)}</b>
                      </article>
                    `
                  )
                  .join("")
              : '<p class="empty-state">Nenhuma venda registrada ainda.</p>'
          }
        </div>
      </section>
    </div>
  `;
}
