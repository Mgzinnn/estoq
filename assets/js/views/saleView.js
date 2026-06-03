import { icon } from "../icons.js";
import { openScanner } from "../scanner.js";
import { findProductByBarcodeInSupabase } from "../productsApi.js";
import { registerSaleCartInSupabase, reverseSaleInSupabase } from "../salesApi.js";
import { loadState } from "../store.js";
import { bindTouchAction, byDateDesc, customerName, effectiveProductPrice, formData, hasPermission, hasPlanFeature, inPeriod, money, normalize, productDiscountPercent, productName, shortDate, toast } from "../utils.js";

let saleSelectedProduct = "";
let saleCart = [];
let pendingSale = null;
let salePeriod = "day";
let saleQuery = "";

function inSalePeriod(value, period) {
  if (period === "fortnight") {
    const date = new Date(value);
    const now = new Date();
    const start = new Date(now);
    start.setHours(0, 0, 0, 0);
    start.setDate(now.getDate() - 14);
    return date >= start && date <= now;
  }
  return inPeriod(value, period);
}

function saleSellerName(state, sellerId) {
  if (!sellerId) return "Não informado";
  return state.users.find((user) => user.id === sellerId)?.name || "Vendedor removido";
}

function saleItemsFromCart(data) {
  const state = loadState();
  return saleCart.map((item) => {
    const product = state.products.find((productItem) => productItem.id === item.productId);
    return { ...item, price: effectiveProductPrice(product) };
  });
}

function cartTotal(state, items = saleCart) {
  return items.reduce((sum, item) => {
    const product = state.products.find((productItem) => productItem.id === item.productId);
    return sum + Number(effectiveProductPrice(product)) * Number(item.qty || 0);
  }, 0);
}

function saleProductSummary(state, sale) {
  const items = sale.items || [];
  if (!items.length) return "Sem produtos";
  if (items.length === 1) return productName(state, items[0].productId);
  return `${productName(state, items[0].productId)} + ${items.length - 1} item(ns)`;
}

function saleStatusText(status) {
  if (status === "refunded") return "Estornada";
  if (status === "canceled") return "Cancelada";
  if (status === "pending") return "A receber";
  return "Concluída";
}

function saleStatusTone(status) {
  if (["refunded", "canceled"].includes(status)) return "warning";
  if (status === "pending") return "danger";
  return "success";
}

function saleHistoryCards(state, sales) {
  const cards = sales
    .map(
      (sale) => `
        <article class="sale-history-card">
          <div class="sale-history-main">
            <div>
              <strong>${customerName(state, sale.customerId)}</strong>
              <small>${shortDate(sale.date)} - ${saleProductSummary(state, sale)}</small>
            </div>
            <div class="sale-history-value">
              <b>${money(sale.total)}</b>
              <span class="badge ${saleStatusTone(sale.status)}">${saleStatusText(sale.status)}</span>
            </div>
          </div>
          <div class="sale-history-meta">
            <span><b>Pagamento</b>${sale.payment}</span>
            <span><b>Vendedor</b>${saleSellerName(state, sale.sellerId)}</span>
            ${sale.sellerCommissionAmount ? `<span><b>Comissão</b>${money(sale.sellerCommissionAmount)}</span>` : ""}
          </div>
          <button class="button soft wide sale-history-action" data-sale-actions="${sale.id}" type="button">${icon("settings", 18)} Ações da venda</button>
        </article>
      `
    )
    .join("");

  return cards || `
    <div class="empty-state sale-empty-state">
      <strong>Nenhuma venda encontrada.</strong>
      <span>Ajuste o filtro ou registre uma nova venda.</span>
    </div>
  `;
}

function saleReceiptNumber(saleId = "") {
  return saleId ? saleId.slice(0, 8).toUpperCase() : "LOCAL";
}

function receiptDate(value) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

function openSaleReceipt(saleId) {
  const state = loadState();
  const sale = state.sales.find((item) => item.id === saleId);
  if (!sale) return;

  const items = sale.items || [];
  const modal = document.createElement("div");
  modal.className = "payment-modal";
  modal.innerHTML = `
    <div class="payment-panel receipt-panel">
      <div class="receipt-paper" data-print-receipt>
        <div class="receipt-brand">
          <strong>${state.settings.companyName || "ESTOQ"}</strong>
          <span>Comprovante interno de venda</span>
        </div>
        <div class="receipt-meta">
          <span>No. ${saleReceiptNumber(sale.id)}</span>
          <span>${receiptDate(sale.date)}</span>
        </div>
        <div class="receipt-lines">
          <div><span>Cliente</span><strong>${customerName(state, sale.customerId)}</strong></div>
          <div><span>Pagamento</span><strong>${sale.payment}</strong></div>
          <div><span>Vendedor</span><strong>${saleSellerName(state, sale.sellerId)}</strong></div>
        </div>
        <div class="receipt-items">
          <div class="receipt-items-head"><span>Produto</span><span>Total</span></div>
          ${
            items
              .map(
                (item) => `
                  <div class="receipt-item">
                    <div>
                      <strong>${productName(state, item.productId)}</strong>
                      <small>${item.qty} x ${money(item.price)}</small>
                    </div>
                    <b>${money(Number(item.qty || 0) * Number(item.price || 0))}</b>
                  </div>
                `
              )
              .join("") || '<div class="receipt-item"><strong>Sem itens</strong></div>'
          }
        </div>
        <div class="receipt-total">
          <span>Total</span>
          <strong>${money(sale.total)}</strong>
        </div>
        <p class="receipt-footer">Comprovante interno. Não substitui documento fiscal.</p>
      </div>
      <div class="form-actions receipt-actions">
        <button class="button ghost" type="button" data-close-receipt>Fechar</button>
        <button class="button primary" type="button" data-print-sale>${icon("receipt", 18)} Imprimir</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  modal.querySelector("[data-close-receipt]").addEventListener("click", () => modal.remove());
  modal.querySelector("[data-print-sale]").addEventListener("click", () => {
    document.body.classList.add("printing-receipt");
    window.print();
    setTimeout(() => document.body.classList.remove("printing-receipt"), 400);
  });
}

function validateSaleItems(state, items) {
  if (!items.length) return "Adicione pelo menos um produto na venda.";

  for (const item of items) {
    const product = state.products.find((productItem) => productItem.id === item.productId);
    if (!product) return "Produto não encontrado.";
    if (product.active === false) return `${product.name} está inativo.`;
    if (Number(item.qty || 0) <= 0) return "Quantidade deve ser maior que zero.";
    if (Number(item.qty || 0) > Number(product.stock || 0)) return `Quantidade maior que o estoque de ${product.name}.`;
  }

  return "";
}

async function commitSale(data) {
  const state = loadState();
  const currentUser = state.users.find((user) => user.id === state.session);
  const sellerId = hasPermission(currentUser, "chooseSaleSeller") ? data.sellerId || "" : currentUser?.id || "";
  const seller = state.users.find((user) => user.id === sellerId);
  const items = saleItemsFromCart(data);
  const itemError = validateSaleItems(state, items);
  if (itemError) {
    toast(itemError, "danger");
    return false;
  }
  if (data.payment === "Fiado" && !hasPlanFeature(state, "receivables")) {
    toast("Venda fiado está disponível em um plano superior.", "danger");
    return false;
  }
  if (data.payment === "Fiado" && (!data.customerId || data.customerId === "walkin")) {
    toast("Venda fiado precisa de cliente cadastrado.", "danger");
    return false;
  }

  const isCreditSale = data.payment === "Fiado";
  let dueDate = null;
  if (isCreditSale) {
    const dueDays = Number(data.dueDays || 0);
    if (!dueDays || dueDays < 1) {
      toast("Informe o prazo de pagamento em dias.", "danger");
      return false;
    }
    const due = new Date();
    due.setDate(due.getDate() + dueDays);
    dueDate = due.toISOString().slice(0, 10);
  }
  const result = await registerSaleCartInSupabase({
    items,
    customerId: data.customerId || "walkin",
    payment: data.payment,
    dueDate,
    sellerId,
    sellerCommissionRate: seller?.role === "seller" ? Number(seller.commissionRate || 0) : 0,
  });

  if (!result.ok) {
    toast(result.message, "danger");
    return false;
  }

  saleSelectedProduct = "";
  saleCart = [];
  toast(isCreditSale ? "Venda fiado registrada e estoque atualizado." : "Venda registrada e estoque atualizado.");
  openSaleReceipt(result.saleId);
  return result;
}

function openPixConfirmation(data) {
  const state = loadState();
  const items = saleItemsFromCart(data);
  const total = cartTotal(state, items);
  const itemCount = items.reduce((sum, item) => sum + Number(item.qty || 0), 0);
  pendingSale = { ...data, items };
  const modal = document.createElement("div");
  modal.className = "payment-modal";
  modal.innerHTML = `
    <div class="payment-panel small-panel">
      <span class="eyebrow">Pix manual</span>
      <h2>Confirmar Pix recebido</h2>
      <div class="manual-payment-box">
        ${icon("cash", 24)}
        <div>
          <strong>${money(total)}</strong>
          <span>${itemCount} item(ns) no carrinho</span>
        </div>
      </div>
      <div class="alert-box">
        <strong>Confira fora do ESTOQ</strong>
        <p>Receba o Pix no app do banco ou na maquininha. Depois confirme abaixo para registrar a venda, baixar estoque e lançar no caixa.</p>
      </div>
      <div class="form-actions">
        <button class="button ghost danger-text" type="button" data-cancel-pix>Cancelar venda</button>
        <button class="button primary" type="button" data-confirm-pix>Confirmar recebimento</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  modal.querySelector("[data-cancel-pix]").addEventListener("click", () => {
    pendingSale = null;
    modal.remove();
    toast("Venda cancelada antes da confirmação.", "warning");
  });

  modal.querySelector("[data-confirm-pix]").addEventListener("click", async () => {
    const button = modal.querySelector("[data-confirm-pix]");
    const originalText = button.textContent;
    button.disabled = true;
    button.textContent = "Confirmando...";

    if (pendingSale && (await commitSale(pendingSale))) {
      pendingSale = null;
      modal.remove();
      document.getElementById("sale-form")?.reset();
    } else {
      button.disabled = false;
      button.textContent = originalText;
    }
  });
}

async function cancelSale(saleId, reason) {
  const result = await reverseSaleInSupabase({ saleId, action: "canceled", reason });
  if (!result.ok) {
    toast(result.message, "danger");
    return;
  }
  toast("Venda cancelada e estoque devolvido.", "warning");
}

async function refundSale(saleId, reason) {
  const result = await reverseSaleInSupabase({ saleId, action: "refunded", reason });
  if (!result.ok) {
    toast(result.message, "danger");
    return;
  }
  toast("Venda estornada, estoque devolvido e caixa ajustado.", "warning");
}

function requireSalePassword(actionLabel, onSuccess) {
  const modal = document.createElement("div");
  modal.className = "payment-modal";
  modal.innerHTML = `
    <div class="payment-panel small-panel">
      <span class="eyebrow">Senha obrigatória</span>
      <h2>${actionLabel}</h2>
      <label>Senha de autorização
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
  const canReverse = hasPermission(user, "reverseSale");
  const reversed = ["refunded", "canceled"].includes(sale.status);

  const modal = document.createElement("div");
  modal.className = "payment-modal";
  modal.innerHTML = `
    <div class="payment-panel small-panel">
      <span class="eyebrow">Ações da venda</span>
      <h2>${money(sale.total)}</h2>
      <p class="muted">${shortDate(sale.date)} · ${customerName(state, sale.customerId)}</p>
      <div class="settings-actions vertical-actions">
        <button class="button primary" type="button" data-action-receipt>${icon("receipt", 18)} Ver comprovante</button>
        <button class="button ghost danger-text" type="button" data-action-cancel ${reversed || !canReverse ? "disabled" : ""}>Cancelar venda</button>
        <button class="button soft" type="button" data-action-refund ${reversed || !canReverse ? "disabled" : ""}>Estornar venda</button>
        <button class="button ghost" type="button" data-action-close>Voltar</button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);

  modal.querySelector("[data-action-close]").addEventListener("click", () => modal.remove());
  modal.querySelector("[data-action-receipt]").addEventListener("click", () => {
    modal.remove();
    openSaleReceipt(saleId);
  });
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
  const optionalFields = document.querySelector(".sale-optional-fields");
  const totalPreview = document.getElementById("sale-total");
  const addButton = document.querySelector("[data-add-sale-item]");

  const updatePreview = () => {
    const state = loadState();
    if (totalPreview) totalPreview.textContent = money(cartTotal(state));
  };

  const addCurrentItem = () => {
    const state = loadState();
    const product = state.products.find((item) => item.id === productSelect?.value);
    const qty = Number(qtyInput?.value || 0);
    if (!product) {
      toast("Escolha um produto para adicionar.", "danger");
      return;
    }
    if (qty <= 0) {
      toast("Informe uma quantidade maior que zero.", "danger");
      return;
    }
    const currentQty = saleCart.find((item) => item.productId === product.id)?.qty || 0;
    if (currentQty + qty > Number(product.stock || 0)) {
      toast(`Estoque insuficiente para ${product.name}.`, "danger");
      return;
    }
    saleCart = saleCart.filter((item) => item.productId !== product.id);
    saleCart.push({ productId: product.id, qty: currentQty + qty });
    saleSelectedProduct = product.id;
    toast(`${product.name} adicionado ao carrinho.`);
    window.dispatchEvent(new CustomEvent("state:changed"));
  };

  productSelect?.addEventListener("change", () => {
    saleSelectedProduct = productSelect.value;
  });
  qtyInput?.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      addCurrentItem();
    }
  });
  addButton?.addEventListener("click", addCurrentItem);
  paymentSelect?.addEventListener("change", () => {
    if (dueDateField) dueDateField.hidden = paymentSelect.value !== "Fiado";
    if (optionalFields && paymentSelect.value === "Fiado") optionalFields.open = true;
  });
  if (dueDateField && paymentSelect) dueDateField.hidden = paymentSelect.value !== "Fiado";
  updatePreview();

  document.querySelectorAll("[data-remove-sale-item]").forEach((button) => {
    button.addEventListener("click", () => {
      saleCart = saleCart.filter((item) => item.productId !== button.dataset.removeSaleItem);
      window.dispatchEvent(new CustomEvent("state:changed"));
    });
  });

  document.querySelector("[data-clear-sale-cart]")?.addEventListener("click", () => {
    saleCart = [];
    toast("Carrinho limpo.", "warning");
    window.dispatchEvent(new CustomEvent("state:changed"));
  });

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitButton = form.querySelector('button[type="submit"]');
    const originalText = submitButton?.textContent || "";
    const data = formData(form);
    const state = loadState();
    const items = saleItemsFromCart(data);
    const itemError = validateSaleItems(state, items);
    if (itemError) {
      toast(itemError, "danger");
      return;
    }
    if (data.payment === "Fiado" && (!data.customerId || data.customerId === "walkin")) {
      toast("Venda fiado precisa de cliente cadastrado.", "danger");
      return;
    }

    if (data.payment === "Pix") {
      openPixConfirmation(data);
      return;
    }

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Salvando venda...";
    }

    const saved = await commitSale(data);

    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = originalText;
    }

    if (saved) form.reset();
  });

  bindTouchAction(document.querySelector("[data-scan-sale]"), () => {
    openScanner(
      async (code) => {
        const result = await findProductByBarcodeInSupabase(code);
        if (!result.ok) {
          toast(result.message, "danger");
          return;
        }

        const product = result.product;
        if (!product) {
          toast("Produto não cadastrado. Cadastre o produto antes de vender.", "warning");
          return;
        }
        if (product.active === false) {
          toast("Este produto está inativo.", "warning");
          return;
        }
        if (Number(product.stock || 0) <= 0) {
          toast("Produto encontrado, mas sem estoque disponível.", "warning");
          return;
        }
        const currentQty = saleCart.find((item) => item.productId === product.id)?.qty || 0;
        if (currentQty + 1 > Number(product.stock || 0)) {
          toast(`Estoque insuficiente para ${product.name}.`, "danger");
          return;
        }
        saleCart = saleCart.filter((item) => item.productId !== product.id);
        saleCart.push({ productId: product.id, qty: currentQty + 1 });
        saleSelectedProduct = product.id;
        window.dispatchEvent(new CustomEvent("state:changed"));
        toast(`${product.name} adicionado ao carrinho.`);
      },
      {
        title: "Ler produto da venda",
        message: "Aponte para o código do produto para carregar automaticamente na venda.",
        submitLabel: "Buscar produto",
      }
    );
  });

  document.querySelectorAll("[data-sale-actions]").forEach((button) => {
    button.addEventListener("click", () => openSaleActionMenu(button.dataset.saleActions));
  });

  document.querySelectorAll("[data-sale-period]").forEach((button) => {
    button.addEventListener("click", () => {
      salePeriod = button.dataset.salePeriod;
      window.dispatchEvent(new CustomEvent("state:changed"));
    });
  });

  document.querySelector("[data-sale-search]")?.addEventListener("input", (event) => {
    saleQuery = event.target.value;
    window.dispatchEvent(new CustomEvent("state:changed"));
  });
}

export function renderSale() {
  const state = loadState();
  const product = state.products.find((item) => item.id === saleSelectedProduct) || state.products[0];
  saleCart = saleCart.filter((cartItem) => {
    const cartProduct = state.products.find((item) => item.id === cartItem.productId);
    return cartProduct && cartProduct.active !== false;
  });
  const allowReceivables = hasPlanFeature(state, "receivables");
  const currentUser = state.users.find((user) => user.id === state.session);
  const canChooseSeller = hasPermission(currentUser, "chooseSaleSeller");
  const canSeeAllSales = hasPermission(currentUser, "viewReports");
  const sellers = canChooseSeller
    ? state.users.filter((user) => user.active !== false && ["seller", "cashier", "manager", "owner"].includes(user.role))
    : [currentUser].filter(Boolean);
  const defaultSellerId = canChooseSeller ? "" : currentUser?.id || "";
  const visibleSales = canSeeAllSales ? state.sales : state.sales.filter((sale) => sale.sellerId === currentUser?.id);
  const filteredSales = visibleSales
    .filter((sale) => inSalePeriod(sale.date, salePeriod))
    .filter((sale) =>
      normalize(`${money(sale.total)} ${sale.total} ${customerName(state, sale.customerId)} ${sale.payment} ${saleSellerName(state, sale.sellerId)} ${(sale.items || [])
        .map((item) => productName(state, item.productId))
        .join(" ")}`).includes(normalize(saleQuery))
    )
    .sort(byDateDesc);
  const currentTotal = cartTotal(state);
  const cartQuantity = saleCart.reduce((sum, item) => sum + Number(item.qty || 0), 0);
  const filteredTotal = filteredSales.reduce((sum, sale) => sum + Number(sale.total || 0), 0);
  queueMicrotask(wireSale);

  return `
    <div class="sale-layout">
      <form id="sale-form" class="panel form-panel sale-panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Venda rápida</span>
            <h2>Nova venda</h2>
          </div>
          <button class="button soft sale-scan-action" type="button" data-scan-sale>${icon("scan", 18)} Escanear Produto</button>
        </div>
        <div class="sale-helper-strip">
          <strong>Caixa rápido</strong>
          <span>Escolha o produto, informe a quantidade e adicione ao carrinho.</span>
        </div>
        <div class="form-grid sale-product-grid">
          <label class="span-2">Produto
            <select name="productId" required>
              ${state.products
                .filter((item) => item.active !== false)
                .map(
                  (item) =>
                    `<option value="${item.id}" ${item.id === product?.id ? "selected" : ""}>${item.name} · ${money(effectiveProductPrice(item))}${productDiscountPercent(item) ? " com desconto" : ""} · ${item.stock} un.</option>`
                )
                .join("")}
            </select>
            <small class="sale-product-hint">Estoque atual: ${product?.stock || 0} ${product?.unit || "un"} - ${money(effectiveProductPrice(product))}${productDiscountPercent(product) ? ` (${productDiscountPercent(product)}% off por validade)` : ""}</small>
          </label>
          <label>Quantidade
            <input name="qty" type="number" min="1" max="${product?.stock || 1}" value="1" required />
          </label>
          <div class="sale-add-action">
            <button class="button primary wide sale-add-button" type="button" data-add-sale-item>${icon("plus", 18)} Adicionar</button>
          </div>
        </div>

        <div class="sale-cart">
          <div class="sale-cart-head">
            <div>
              <strong>Carrinho</strong>
              <span>${cartQuantity} item(ns)</span>
            </div>
            <b>${money(currentTotal)}</b>
          </div>
          <div class="sale-cart-list">
            ${
              saleCart
                .map((cartItem) => {
                  const cartProduct = state.products.find((item) => item.id === cartItem.productId);
                  return `
                    <div class="sale-cart-row">
                      <div>
                        <strong>${cartProduct?.name || "Produto removido"}</strong>
                        <small>${cartItem.qty} x ${money(effectiveProductPrice(cartProduct))}</small>
                      </div>
                      <div class="row-actions">
                        <b>${money(Number(cartItem.qty || 0) * Number(effectiveProductPrice(cartProduct)))}</b>
                        <button class="icon-button" type="button" data-remove-sale-item="${cartItem.productId}" title="Remover item">${icon("trash", 17)}</button>
                      </div>
                    </div>
                  `;
                })
                .join("") || '<div class="sale-cart-empty">Adicione produtos para montar a venda.</div>'
            }
          </div>
          ${saleCart.length ? '<button class="button ghost danger-text sale-clear" type="button" data-clear-sale-cart>Limpar carrinho</button>' : ""}
        </div>

        <div class="sale-checkout-box">
          <div class="sale-checkout-head">
            <span class="eyebrow">Pagamento</span>
            <strong>Fechar venda</strong>
          </div>
          <div class="form-grid">
          <label>Forma de pagamento
            <select name="payment">
              <option>Pix</option>
              <option>Dinheiro</option>
              <option>Débito</option>
              <option>Crédito</option>
              <option>Boleto</option>
              ${allowReceivables ? "<option>Fiado</option>" : ""}
            </select>
          </label>
          <div class="phase-note span-2">
            Confira o pagamento fora do ESTOQ antes de finalizar. Pix, crédito e débito são manuais nesta fase.
          </div>
          <label data-due-date-field>Prazo do fiado
            <input name="dueDays" type="number" min="1" inputmode="numeric" placeholder="Informe os dias" />
          </label>
          <details class="sale-optional-fields span-2">
            <summary>Cliente e vendedor</summary>
            <div class="form-grid">
          <label>Cliente
            <select name="customerId">
              <option value="walkin">Cliente avulso / não informado</option>
              ${state.customers
                .map(
                  (customer) =>
                    `<option value="${customer.id}">${customer.name} · ${customer.documentType?.toUpperCase() || "NÃO INFORMADO"} ${customer.document || ""}</option>`
                )
                .join("")}
            </select>
          </label>
          <label>Vendedor
            <select name="sellerId">
              ${canChooseSeller ? '<option value="">Não informado</option>' : ""}
              ${sellers
                .map((seller) => `<option value="${seller.id}" ${seller.id === defaultSellerId ? "selected" : ""}>${seller.name}${seller.role === "seller" ? ` - ${Number(seller.commissionRate || 0).toFixed(2)}%` : ""}</option>`)
                .join("")}
            </select>
          </label>
            </div>
          </details>
          </div>
        </div>
        <div class="sale-total">
          <span>Total a receber</span>
          <strong id="sale-total">${money(currentTotal)}</strong>
        </div>
        <button class="button primary wide" type="submit">${icon("cart", 18)} Finalizar venda</button>
      </form>

      <section class="panel sale-history-panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Histórico</span>
            <h2>${canSeeAllSales ? "Vendas recentes" : "Minhas vendas"}</h2>
          </div>
        </div>
        <div class="sale-history-summary">
          <article>
            <span>Vendas no filtro</span>
            <strong>${filteredSales.length}</strong>
          </article>
          <article>
            <span>Total vendido</span>
            <strong>${money(filteredTotal)}</strong>
          </article>
        </div>
        <div class="segmented cash-periods">
          <button class="${salePeriod === "day" ? "active" : ""}" data-sale-period="day">Dia</button>
          <button class="${salePeriod === "week" ? "active" : ""}" data-sale-period="week">Semana</button>
          <button class="${salePeriod === "fortnight" ? "active" : ""}" data-sale-period="fortnight">15 dias</button>
          <button class="${salePeriod === "month" ? "active" : ""}" data-sale-period="month">Mês</button>
          <button class="${salePeriod === "year" ? "active" : ""}" data-sale-period="year">Ano</button>
          <button class="${salePeriod === "all" ? "active" : ""}" data-sale-period="all">Todos</button>
        </div>
        <input class="search-input table-search" data-sale-search placeholder="Buscar valor, produto ou cliente" value="${saleQuery}" />
        <div class="sale-history-list">
          ${saleHistoryCards(state, filteredSales)}
        </div>
      </section>
    </div>
  `;
}
