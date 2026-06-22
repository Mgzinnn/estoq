import { receiveAccountInSupabase, registerCashClosingInSupabase, registerCashExpenseInSupabase } from "../financeApi.js";
import { loadState } from "../store.js";
import { byDateDesc, customerName, escapeHtml, formData, hasPlanFeature, inPeriod, money, shortDate, toast } from "../utils.js";

let cashPeriod = "day";
let cashSelectedDate = localDateValue();

function periodLabel(period) {
  return { day: "hoje", date: "no dia", week: "semana", month: "mês", year: "ano", all: "total" }[period] || "hoje";
}

function localDateValue(date = new Date()) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

function inCashPeriod(date) {
  if (cashPeriod === "date") {
    return date?.slice(0, 10) === cashSelectedDate;
  }
  return inPeriod(date, cashPeriod);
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
          <option>Débito</option>
          <option>Crédito</option>
          <option>Transferência</option>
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
  modal.querySelector("[data-confirm-receive]").addEventListener("click", async () => {
    const payment = modal.querySelector('[name="payment"]').value;
    const button = modal.querySelector("[data-confirm-receive]");
    const originalText = button.textContent;
    button.disabled = true;
    button.textContent = "Recebendo...";

    const result = await receiveAccountInSupabase({ receivableId, payment });
    if (!result.ok) {
      button.disabled = false;
      button.textContent = originalText;
      toast(result.message, "danger");
      return;
    }

    modal.remove();
    toast("Recebimento registrado no caixa.");
  });
}

function wireCash() {
  const form = document.getElementById("cash-form");
  const closingForm = document.getElementById("cash-closing-form");

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = formData(form);
    const button = form.querySelector('button[type="submit"]');
    const originalText = button?.textContent || "";
    if (button) {
      button.disabled = true;
      button.textContent = "Registrando...";
    }

    const result = await registerCashExpenseInSupabase({
      description: data.description,
      amount: data.amount,
      payment: data.payment,
    });

    if (button) {
      button.disabled = false;
      button.textContent = originalText;
    }

    if (!result.ok) {
      toast(result.message, "danger");
      return;
    }

    toast("Despesa registrada no caixa.");
    form.reset();
  });

  closingForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = formData(closingForm);
    const state = loadState();
    const todayMovements = state.cashMovements.filter((item) => inPeriod(item.date, "day"));
    const income = todayMovements.filter((item) => item.type === "entrada").reduce((sum, item) => sum + Number(item.amount), 0);
    const expense = todayMovements.filter((item) => item.type === "saida").reduce((sum, item) => sum + Number(item.amount), 0);
    const expected = Number(data.openingAmount || 0) + income - expense;
    const counted = Number(data.countedAmount || 0);
    const button = closingForm.querySelector('button[type="submit"]');
    const originalText = button?.textContent || "";

    if (button) {
      button.disabled = true;
      button.textContent = "Salvando...";
    }

    const result = await registerCashClosingInSupabase({
      openingAmount: data.openingAmount,
      expectedAmount: expected,
      countedAmount: counted,
      responsible: data.responsible,
      notes: data.notes,
    });

    if (button) {
      button.disabled = false;
      button.textContent = originalText;
    }

    if (!result.ok) {
      toast(result.message, "danger");
      return;
    }

    toast("Fechamento de caixa registrado.");
    closingForm.reset();
  });

  document.querySelectorAll("[data-cash-period]").forEach((button) => {
    button.addEventListener("click", () => {
      cashPeriod = button.dataset.cashPeriod;
      window.dispatchEvent(new CustomEvent("state:changed"));
    });
  });

  document.querySelector("[data-cash-date]")?.addEventListener("change", (event) => {
    cashSelectedDate = event.target.value || localDateValue();
    cashPeriod = "date";
    window.dispatchEvent(new CustomEvent("state:changed"));
  });

  document.querySelectorAll("[data-receive-account]").forEach((button) => {
    button.addEventListener("click", () => openReceiveModal(button.dataset.receiveAccount));
  });
}

function movementCards(movements) {
  const cards = movements
    .slice()
    .sort(byDateDesc)
    .map(
      (item) => `
        <div class="ledger-row">
          <div class="ledger-main">
            <strong>${escapeHtml(item.description)}</strong>
            <small>${shortDate(item.date)} - ${escapeHtml(item.payment)}</small>
          </div>
          <div class="ledger-meta">
            <span class="badge ${item.type === "entrada" ? "success" : "warning"}">${item.type === "entrada" ? "Venda" : "Saída"}</span>
            <b>${money(item.amount)}</b>
          </div>
        </div>
      `
    )
    .join("");

  return cards || '<div class="empty-state compact-empty">Nenhum movimento neste período.</div>';
}

function receivableCards(state, openReceivables) {
  const cards = openReceivables
    .slice()
    .sort(byDateDesc)
    .map(
      (item) => `
        <div class="ledger-row">
          <div class="ledger-main">
            <strong>${customerName(state, item.customerId)}</strong>
            <small>${escapeHtml(item.description || "Venda fiado")} - vence ${formatDueDate(item.dueDate)}</small>
          </div>
          <div class="ledger-meta">
            <b>${money(item.amount)}</b>
            <button class="button soft" type="button" data-receive-account="${item.id}">Receber</button>
          </div>
        </div>
      `
    )
    .join("");

  return cards || '<div class="empty-state compact-empty">Nenhuma conta em aberto.</div>';
}

function closingCards(cashClosings) {
  const cards = cashClosings
    .slice()
    .sort(byDateDesc)
    .slice(0, 5)
    .map(
      (closing) => `
        <div class="mini-ledger-row">
          <span>${shortDate(closing.date)}</span>
          <strong>${money(closing.expectedAmount)}</strong>
          <span class="badge ${Number(closing.difference) === 0 ? "success" : "warning"}">${money(closing.difference)}</span>
        </div>
      `
    )
    .join("");

  return cards || '<div class="empty-state compact-empty">Nenhum fechamento.</div>';
}

export function renderCash() {
  const state = loadState();
  const movements = state.cashMovements.filter((item) => inCashPeriod(item.date));
  const income = movements.filter((item) => item.type === "entrada").reduce((sum, item) => sum + item.amount, 0);
  const expense = movements.filter((item) => item.type === "saida").reduce((sum, item) => sum + item.amount, 0);
  const openReceivables = (state.accountsReceivable || []).filter((item) => item.status === "open");
  const allowReceivables = hasPlanFeature(state, "receivables");
  const openTotal = openReceivables.reduce((sum, item) => sum + Number(item.amount), 0);
  queueMicrotask(wireCash);

  return `
    <div class="cash-page">
      <section class="metrics-grid cash-metrics">
        <article class="metric-card green"><span>Entradas ${periodLabel(cashPeriod)}</span><strong>${money(income)}</strong><small>Vendas realizadas</small></article>
        <article class="metric-card amber"><span>Saídas ${periodLabel(cashPeriod)}</span><strong>${money(expense)}</strong><small>Despesas registradas</small></article>
        <article class="metric-card"><span>Saldo ${periodLabel(cashPeriod)}</span><strong>${money(income - expense)}</strong><small>Resultado filtrado</small></article>
        ${allowReceivables ? `<article class="metric-card"><span>A receber</span><strong>${money(openTotal)}</strong><small>${openReceivables.length} contas em aberto</small></article>` : ""}
      </section>

      <div class="cash-layout">
        <section class="panel cash-history">
          <div class="section-head">
            <div>
              <span class="eyebrow">Histórico</span>
              <h2>Fluxo de caixa</h2>
            </div>
          </div>
          <div class="segmented cash-periods">
            <button class="${cashPeriod === "day" ? "active" : ""}" data-cash-period="day">Dia</button>
            <button class="${cashPeriod === "date" ? "active" : ""}" data-cash-period="date">Escolher dia</button>
            <button class="${cashPeriod === "week" ? "active" : ""}" data-cash-period="week">Semana</button>
            <button class="${cashPeriod === "month" ? "active" : ""}" data-cash-period="month">Mês</button>
            <button class="${cashPeriod === "year" ? "active" : ""}" data-cash-period="year">Ano</button>
            <button class="${cashPeriod === "all" ? "active" : ""}" data-cash-period="all">Todos</button>
          </div>
          <div class="date-filter-box">
            <label>Ver caixa do dia
              <input type="date" value="${cashSelectedDate}" data-cash-date />
            </label>
          </div>
          <div class="ledger-list cash-ledger-list">
            ${movementCards(movements)}
          </div>

          ${
            allowReceivables
              ? `<div class="section-head compact-head">
                  <div>
                    <span class="eyebrow">Fiado</span>
                    <h2>Contas a receber</h2>
                  </div>
                </div>
                <div class="ledger-list cash-ledger-list">
                  ${receivableCards(state, openReceivables)}
                </div>`
              : `<div class="info-box compact-head"><strong>Contas a receber</strong><p>Venda fiado e recebimentos ficam disponíveis em um plano superior.</p></div>`
          }
        </section>

        <aside class="cash-side">
          <form id="cash-form" class="panel form-panel cash-card">
            <div class="section-head">
              <div>
                <span class="eyebrow">Saída</span>
                <h2>Nova despesa</h2>
              </div>
            </div>
            <div class="form-grid cash-form-grid">
              <label>Valor
                <input name="amount" type="number" step="0.01" min="0" required />
              </label>
              <label>Pagamento
                <select name="payment">
                  <option>Pix</option>
                  <option>Dinheiro</option>
                  <option>Crédito</option>
                  <option>Débito</option>
                  <option>Boleto</option>
                  <option>Transferência</option>
                </select>
              </label>
              <label class="span-2">Descrição
                <input name="description" required placeholder="Ex: Compra de embalagem" />
              </label>
            </div>
            <button class="button primary wide" type="submit">Registrar saída</button>
          </form>

          <form id="cash-closing-form" class="panel form-panel cash-card">
            <div class="section-head">
              <div>
                <span class="eyebrow">Fechamento</span>
                <h2>Fechar caixa</h2>
              </div>
            </div>
            <div class="form-grid cash-form-grid">
              <label>Saldo inicial
                <input name="openingAmount" type="number" step="0.01" min="0" value="0" />
              </label>
              <label>Valor contado
                <input name="countedAmount" type="number" step="0.01" min="0" required />
              </label>
              <label class="span-2">Responsável
                <input name="responsible" required placeholder="Quem fechou o caixa" />
              </label>
              <label class="span-2">Observações
                <input name="notes" placeholder="Ex: diferenca por troco, sangria..." />
              </label>
            </div>
            <button class="button soft wide" type="submit">Registrar fechamento</button>
          </form>

          <section class="panel cash-card cash-closing-card">
            <div class="section-head">
              <div>
                <span class="eyebrow">Fechamentos</span>
                <h2>Conferências</h2>
              </div>
            </div>
            <div class="mini-ledger-list">
              ${closingCards(state.cashClosings)}
            </div>
          </section>
        </aside>
      </div>
    </div>
  `;
}
