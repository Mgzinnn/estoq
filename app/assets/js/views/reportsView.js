import { syncReportSnapshotFromSupabase } from "../reportsApi.js";
import { syncSalesFromSupabase } from "../salesApi.js";
import { loadState } from "../store.js";
import { syncTeamFromSupabase } from "../teamApi.js";
import { byDateDesc, customerName, escapeHtml, inPeriod, money, productName, shortDate, toast } from "../utils.js";

let reportPeriod = "month";
let reportLoading = false;

function periodLabel(period) {
  return { day: "hoje", week: "semana", month: "mês", year: "ano", all: "todos" }[period] || "mês";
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

function saleCost(state, sale) {
  return sale.items.reduce((sum, item) => {
    const product = state.products.find((entry) => entry.id === item.productId);
    return sum + Number(item.cost ?? product?.cost ?? 0) * Number(item.qty || 0);
  }, 0);
}

function sellerName(state, sellerId) {
  if (!sellerId) return "Não informado";
  return escapeHtml(state.users.find((user) => user.id === sellerId)?.name || "Vendedor removido");
}

function sellerRate(state, sellerId) {
  return Number(state.users.find((user) => user.id === sellerId)?.commissionRate || 0);
}

function localSnapshot(state) {
  const sales = state.sales.filter((sale) => !["refunded", "canceled"].includes(sale.status) && inPeriod(sale.date, reportPeriod));
  const paidSales = sales.filter((sale) => sale.status !== "pending");
  const gross = sales.reduce((sum, sale) => sum + Number(sale.total), 0);
  const commissionTotal = sales.reduce((sum, sale) => sum + Number(sale.sellerCommissionAmount || 0), 0);
  const received = paidSales.reduce((sum, sale) => sum + Number(sale.total), 0);
  const pending = (state.accountsReceivable || [])
    .filter((item) => item.status === "open" && inPeriod(item.date, reportPeriod))
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const cost = sales.reduce((sum, sale) => sum + saleCost(state, sale), 0);
  const stockCost = state.products.reduce((sum, product) => sum + Number(product.cost || 0) * Number(product.stock || 0), 0);
  const stockSaleValue = state.products.reduce((sum, product) => sum + Number(product.price || 0) * Number(product.stock || 0), 0);
  const lowStock = state.products.filter((product) => Number(product.stock) <= Number(product.minStock));
  const topProducts = new Map();
  const payments = new Map();
  const sellers = new Map();
  let unitsSold = 0;

  sales.forEach((sale) => {
    sale.items.forEach((item) => {
      const row = topProducts.get(item.productId) || { productId: item.productId, productName: productName(state, item.productId), qty: 0, total: 0 };
      row.qty += Number(item.qty || 0);
      row.total += Number(item.qty || 0) * Number(item.price || 0);
      unitsSold += Number(item.qty || 0);
      topProducts.set(item.productId, row);
    });
    const payment = payments.get(sale.payment) || { payment: sale.payment, count: 0, total: 0 };
    payment.count += 1;
    payment.total += Number(sale.total || 0);
    payments.set(sale.payment, payment);

    if (sale.sellerId) {
      const sellerId = sale.sellerId;
      const seller = sellers.get(sellerId) || {
        sellerId,
        sellerName: sellerName(state, sellerId),
        commissionRate: sellerRate(state, sellerId),
        count: 0,
        total: 0,
        commission: 0,
        lastSale: sale.date,
      };
      seller.count += 1;
      seller.total += Number(sale.total || 0);
      seller.commission += Number(sale.sellerCommissionAmount || 0);
      if (new Date(sale.date) > new Date(seller.lastSale)) seller.lastSale = sale.date;
      sellers.set(sellerId, seller);
    }
  });

  return {
    period: reportPeriod,
    metrics: {
      gross,
      received,
      pending,
      cost,
      profit: gross - cost,
      commissionTotal,
      netProfit: gross - cost - commissionTotal,
      averageTicket: sales.length ? gross / sales.length : 0,
      unitsSold,
      margin: gross > 0 ? Math.round(((gross - cost) / gross) * 100) : 0,
      salesCount: sales.length,
      stockCost,
      stockSaleValue,
      lowStockCount: lowStock.length,
    },
    topProducts: Array.from(topProducts.values()).sort((a, b) => b.qty - a.qty).slice(0, 8),
    payments: Array.from(payments.values()).sort((a, b) => b.total - a.total),
    sellers: Array.from(sellers.values()).sort((a, b) => b.total - a.total),
    sales: sales.slice().sort(byDateDesc).slice(0, 12).map((sale) => ({
      id: sale.id,
      date: sale.date,
      customerName: customerName(state, sale.customerId),
      productName: productName(state, sale.items[0]?.productId),
      payment: sale.payment,
      sellerName: sellerName(state, sale.sellerId),
      sellerCommissionAmount: Number(sale.sellerCommissionAmount || 0),
      status: sale.status,
      total: sale.total,
    })),
    lowStock: lowStock.slice(0, 12).map((product) => ({
      id: product.id,
      name: product.name,
      category: product.category,
      stock: product.stock,
      minStock: product.minStock,
    })),
  };
}

function currentSnapshot(state) {
  const local = localSnapshot(state);
  if (state.reportSnapshot?.period !== reportPeriod) return local;
  return {
    ...state.reportSnapshot,
    metrics: {
      ...(state.reportSnapshot.metrics || {}),
      commissionTotal: local.metrics.commissionTotal,
      netProfit: local.metrics.netProfit,
      averageTicket: local.metrics.averageTicket,
      unitsSold: local.metrics.unitsSold,
    },
    sellers: local.sellers,
    sales: local.sales,
  };
}

async function refreshReport(force = false) {
  if (reportLoading) return;
  reportLoading = true;
  const [result] = await Promise.all([
    syncReportSnapshotFromSupabase({ period: reportPeriod, force }),
    syncSalesFromSupabase({ force }),
    syncTeamFromSupabase({ force }),
  ]);
  reportLoading = false;
  if (!result.ok) {
    toast(result.message, "danger");
    return;
  }
  window.dispatchEvent(new CustomEvent("state:changed"));
}

function wireReports() {
  document.querySelectorAll("[data-report-period]").forEach((button) => {
    button.addEventListener("click", () => {
      reportPeriod = button.dataset.reportPeriod;
      window.dispatchEvent(new CustomEvent("state:changed"));
      refreshReport(true);
    });
  });

  document.querySelector("[data-refresh-reports]")?.addEventListener("click", () => refreshReport(true));

  const state = loadState();
  if (state.reportSnapshot?.period !== reportPeriod) refreshReport(false);
}

export function renderReports() {
  const state = loadState();
  const snapshot = currentSnapshot(state);
  const metrics = snapshot.metrics || {};
  queueMicrotask(wireReports);

  return `
    <div class="page-grid">
      <section class="panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Gestão</span>
            <h2>Relatórios do período</h2>
          </div>
          <button class="button soft" type="button" data-refresh-reports>${reportLoading ? "Atualizando..." : "Atualizar"}</button>
        </div>
        <div class="segmented">
          <button class="${reportPeriod === "day" ? "active" : ""}" data-report-period="day">Dia</button>
          <button class="${reportPeriod === "week" ? "active" : ""}" data-report-period="week">Semana</button>
          <button class="${reportPeriod === "month" ? "active" : ""}" data-report-period="month">Mês</button>
          <button class="${reportPeriod === "year" ? "active" : ""}" data-report-period="year">Ano</button>
          <button class="${reportPeriod === "all" ? "active" : ""}" data-report-period="all">Todos</button>
        </div>
      </section>

      <section class="metrics-grid">
        ${metric("Vendido no " + periodLabel(reportPeriod), money(metrics.gross), `${metrics.salesCount || 0} vendas válidas`, "green")}
        ${metric("Recebido", money(metrics.received), "Entrou no caixa", "")}
        ${metric("A receber", money(metrics.pending), "Fiado em aberto", "amber")}
        ${metric("Lucro bruto", money(metrics.profit), `${Number(metrics.margin || 0)}% de margem`, Number(metrics.profit || 0) >= 0 ? "green" : "amber")}
      </section>

      <section class="metrics-grid">
        ${metric("Lucro líquido", money(metrics.netProfit), "Depois das comissões", Number(metrics.netProfit || 0) >= 0 ? "green" : "amber")}
        ${metric("Comissões", money(metrics.commissionTotal), "Valor a pagar aos vendedores", "amber")}
        ${metric("Ticket médio", money(metrics.averageTicket), "Média por venda", "")}
        ${metric("Itens vendidos", Number(metrics.unitsSold || 0), "Quantidade total do período", "")}
      </section>

      <section class="metrics-grid">
        ${metric("Custo vendido", money(metrics.cost), "Baseado no custo da venda", "")}
        ${metric("Valor em estoque", money(metrics.stockSaleValue), "Preço de venda atual", "")}
        ${metric("Custo em estoque", money(metrics.stockCost), "Capital parado", "amber")}
        ${metric("Estoque baixo", metrics.lowStockCount || 0, "Produtos para repor", Number(metrics.lowStockCount || 0) ? "amber" : "green")}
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
                ${(snapshot.topProducts || [])
                  .map(
                    (row) => `
                      <tr>
                        <td>${row.productName}</td>
                        <td>${Number(row.qty || 0)}</td>
                        <td>${money(row.total)}</td>
                      </tr>
                    `
                  )
                  .join("") || '<tr><td colspan="3">Sem vendas no período.</td></tr>'}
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
                ${(snapshot.payments || [])
                  .map(
                    (row) => `
                      <tr>
                        <td>${escapeHtml(row.payment || "Não informado")}</td>
                        <td>${Number(row.count || 0)}</td>
                        <td>${money(row.total)}</td>
                      </tr>
                    `
                  )
                  .join("") || '<tr><td colspan="3">Sem pagamentos no período.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section class="panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Vendedores</span>
            <h2>Desempenho e comissão</h2>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Vendedor</th><th>Vendas</th><th>Total vendido</th><th>Comissão</th><th>Última venda</th></tr></thead>
            <tbody>
              ${(snapshot.sellers || [])
                .map(
                  (seller) => `
                    <tr>
                      <td>${seller.sellerName}<br><small>${Number(seller.commissionRate || 0).toFixed(2)}%</small></td>
                      <td>${Number(seller.count || 0)}</td>
                      <td>${money(seller.total)}</td>
                      <td>${money(seller.commission)}</td>
                      <td>${seller.lastSale ? shortDate(seller.lastSale) : "Sem vendas"}</td>
                    </tr>
                  `
                )
                .join("") || '<tr><td colspan="5">Nenhuma venda com vendedor neste período.</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>

      <section class="panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Estoque</span>
            <h2>Produtos em alerta</h2>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Produto</th><th>Categoria</th><th>Atual</th><th>Mínimo</th></tr></thead>
            <tbody>
              ${(snapshot.lowStock || [])
                .map(
                  (product) => `
                    <tr>
                      <td>${escapeHtml(product.name)}</td>
                      <td>${escapeHtml(product.category || "Geral")}</td>
                      <td>${Number(product.stock || 0)}</td>
                      <td>${Number(product.minStock || 0)}</td>
                    </tr>
                  `
                )
                .join("") || '<tr><td colspan="4">Nenhum produto em alerta.</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>

      <section class="panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Vendas</span>
            <h2>Últimas vendas analisadas</h2>
          </div>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Data</th><th>Cliente</th><th>Produto</th><th>Pagamento</th><th>Vendedor</th><th>Status</th><th>Total</th></tr></thead>
            <tbody>
              ${(snapshot.sales || [])
                .map(
                  (sale) => `
                    <tr>
                      <td>${shortDate(sale.date)}</td>
                      <td>${sale.customerName || "Cliente avulso"}</td>
                      <td>${sale.productName || "Produto removido"}</td>
                      <td>${escapeHtml(sale.payment || "Não informado")}</td>
                      <td>${sale.sellerName || "Não informado"}${Number(sale.sellerCommissionAmount || 0) ? `<br><small>${money(sale.sellerCommissionAmount)}</small>` : ""}</td>
                      <td><span class="badge ${sale.status === "pending" ? "warning" : "success"}">${sale.status === "pending" ? "a receber" : "recebida"}</span></td>
                      <td>${money(sale.total)}</td>
                    </tr>
                  `
                )
                .join("") || '<tr><td colspan="7">Sem vendas no período.</td></tr>'}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;
}
