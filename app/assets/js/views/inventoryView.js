import { icon } from "../icons.js";
import { registerStockMovementInSupabase, syncStockMovementsFromSupabase } from "../inventoryApi.js";
import { openScanner } from "../scanner.js";
import { findProductByBarcodeInSupabase } from "../productsApi.js";
import { loadState, updateState } from "../store.js";
import { bindTouchAction, byDateDesc, effectiveProductPrice, escapeHtml, formData, money, normalize, productDiscountPercent, productName, productValidity, shortDate, toast } from "../utils.js";

let inventorySelectedProduct = "";
let inventoryProductFilter = "";
let inventoryCategoryFilter = "todas";
let syncWarningShown = false;
let registeringMovement = false;
let globalMovementListenerReady = false;

function movementLabel(type) {
  if (type === "entrada") return "Entrada";
  if (type === "transferencia") return "Transferência";
  return "Saída";
}

function formatExpirationDate(value) {
  if (!value) return "Sem data";
  return new Intl.DateTimeFormat("pt-BR").format(new Date(`${value}T00:00:00`));
}

async function handleMovementSubmit(form, submitButton = null) {
  if (!form || registeringMovement) return;

  const button = submitButton || form.querySelector("[data-register-movement]");
  const originalSubmitText = button?.textContent || "";
  const data = formData(form);
  const qty = Number(data.qty);
  const type = data.type;

  if (!data.productId || !qty || qty <= 0) {
    toast("Selecione um produto e informe uma quantidade válida.", "danger");
    return;
  }

  try {
    registeringMovement = true;
    if (button) {
      button.disabled = true;
      button.textContent = "Registrando...";
    }

    toast("Registrando movimentação...");
    const result = await registerStockMovementInSupabase({
      productId: data.productId,
      type,
      qty,
      reason: data.reason || movementLabel(type),
    });

    if (!result.ok) {
      toast(result.message, "danger");
      return;
    }

    toast("Estoque atualizado.");
    form.reset();
    inventorySelectedProduct = "";
    window.dispatchEvent(new CustomEvent("state:changed"));
  } catch (error) {
    toast(error?.message || "Não foi possível registrar o movimento.", "danger");
  } finally {
    registeringMovement = false;
    if (button) {
      button.disabled = false;
      button.textContent = originalSubmitText;
    }
  }
}

function ensureGlobalMovementListener() {
  if (globalMovementListenerReady) return;
  globalMovementListenerReady = true;

  const submitFromButton = (event) => {
    const button = event.target.closest("[data-register-movement]");
    if (!button) return;
    event.preventDefault();
    handleMovementSubmit(button.closest("#inventory-form"), button);
  };

  document.addEventListener("click", submitFromButton, true);
  window.addEventListener("estoq:register-stock-movement", () => {
    const form = document.getElementById("inventory-form");
    handleMovementSubmit(form, form?.querySelector("[data-register-movement]"));
  });
}

function wireInventory() {
  const form = document.getElementById("inventory-form");
  const settingsForm = document.getElementById("stock-settings-form");
  const productFilter = document.getElementById("stock-product-filter");
  const categoryFilter = document.getElementById("stock-category-filter");

  ensureGlobalMovementListener();

  syncStockMovementsFromSupabase().then((result) => {
    if (!result.ok && !syncWarningShown) {
      syncWarningShown = true;
      toast(`Movimentos ainda não sincronizaram: ${result.message}`, "warning");
    }
  });

  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    handleMovementSubmit(form);
  });

  settingsForm?.addEventListener("submit", (event) => {
    event.preventDefault();
    const data = formData(settingsForm);
    updateState((state) => {
      state.settings.lowStockDefault = Number(data.lowStockDefault);
    });
    toast("Alerta padrão de estoque salvo.");
  });

  productFilter?.addEventListener("input", (event) => {
    inventoryProductFilter = event.target.value;
    window.dispatchEvent(new CustomEvent("state:changed"));
  });

  categoryFilter?.addEventListener("change", (event) => {
    inventoryCategoryFilter = event.target.value;
    window.dispatchEvent(new CustomEvent("state:changed"));
  });

  bindTouchAction(document.querySelector("[data-scan-inventory]"), () => {
    openScanner(
      async (code) => {
        const barcode = String(code || "").trim();
        const result = await findProductByBarcodeInSupabase(barcode);
        if (!result.ok) {
          toast(result.message, "danger");
          return;
        }

        const product = result.product;
        if (!product) {
          inventoryProductFilter = barcode;
          toast("Produto não cadastrado.", "warning");
          window.dispatchEvent(new CustomEvent("state:changed"));
          return;
        }
        inventorySelectedProduct = product.id;
        inventoryProductFilter = barcode;
        window.dispatchEvent(new CustomEvent("state:changed"));
        toast(`${product.name} selecionado no estoque.`);
      },
      {
        title: "Ler produto do estoque",
        message: "Aponte para o código para selecionar o produto na movimentação de estoque.",
        submitLabel: "Selecionar produto",
      }
    );
  });
}

export function renderInventory() {
  const state = loadState();
  const categories = [...new Set(state.products.map((product) => product.category).filter(Boolean))];
  const filteredProducts = state.products.filter((product) => {
    const matchesText = normalize(`${product.name} ${product.barcode}`).includes(normalize(inventoryProductFilter));
    const matchesCategory = inventoryCategoryFilter === "todas" || product.category === inventoryCategoryFilter;
    return matchesText && matchesCategory;
  });
  const validityAlerts = state.products
    .map((product) => ({ product, validity: productValidity(product) }))
    .filter((item) => item.validity.days !== null && item.validity.days <= 30)
    .sort((a, b) => a.validity.days - b.validity.days);

  queueMicrotask(wireInventory);
  return `
    <div class="inventory-layout">
      <div class="page-grid">
        <form id="inventory-form" class="panel form-panel">
          <div class="section-head">
            <div>
              <span class="eyebrow">Movimentar</span>
              <h2>Entrada, saída e transferência</h2>
            </div>
            <button class="button soft" type="button" data-scan-inventory>${icon("scan", 18)} Escanear Produto</button>
          </div>
          <div class="form-grid">
            <label class="span-2">Produto
              <select name="productId" required>
                <option value="">Selecione</option>
                ${state.products
                  .map(
                    (product) =>
                      `<option value="${escapeHtml(product.id)}" ${inventorySelectedProduct === product.id ? "selected" : ""}>${escapeHtml(product.name)} · ${product.stock} un.</option>`
                  )
                  .join("")}
              </select>
            </label>
            <label>Tipo
              <select name="type">
                <option value="entrada">Entrada</option>
                <option value="saida">Saída</option>
                <option value="transferencia">Transferência</option>
              </select>
            </label>
            <label>Quantidade
              <input name="qty" type="number" min="1" required />
            </label>
            <label class="span-2">Motivo / destino
              <input name="reason" placeholder="Compra, ajuste, perda, transferência para filial..." />
            </label>
          </div>
          <button class="button primary wide" type="button" data-register-movement onclick="window.dispatchEvent(new CustomEvent('estoq:register-stock-movement'))">Registrar movimentação</button>
        </form>

        <form id="stock-settings-form" class="panel form-panel">
          <div class="section-head">
            <div>
              <span class="eyebrow">Alerta</span>
              <h2>Padrão de estoque baixo</h2>
            </div>
          </div>
          <label>Quantidade mínima padrão
            <input name="lowStockDefault" type="number" min="1" value="${state.settings.lowStockDefault}" />
          </label>
          <button class="button soft wide" type="submit">Salvar alerta padrão</button>
        </form>
      </div>

      <div class="inventory-main">
        <section class="panel">
          <div class="section-head">
            <div>
              <span class="eyebrow">Validade</span>
              <h2>Produtos próximos do vencimento</h2>
            </div>
          </div>
          <div class="validity-alert-grid">
            ${
              validityAlerts.length
                ? validityAlerts
                    .slice(0, 8)
                    .map(({ product, validity }) => {
                      const discount = productDiscountPercent(product);
                      return `
                        <article class="validity-alert-card ${validity.tone}">
                          <div>
                            <strong>${escapeHtml(product.name)}</strong>
                            <span>${validity.label}</span>
                          </div>
                          <div>
                            <b>${discount ? `${discount}% off` : "Sem desconto"}</b>
                            <small>${discount ? `Preço: ${money(effectiveProductPrice(product))}` : "Use Produtos para aplicar desconto"}</small>
                          </div>
                        </article>
                      `;
                    })
                    .join("")
                : '<p class="empty-state">Nenhum produto vencido ou próximo do vencimento.</p>'
            }
          </div>
        </section>

        <section class="panel">
          <div class="section-head">
            <div>
              <span class="eyebrow">Estoque atual</span>
              <h2>Consulta por produto e categoria</h2>
            </div>
          </div>
          <div class="filter-bar">
            <input class="search-input" id="stock-product-filter" placeholder="Filtrar por produto ou código" value="${inventoryProductFilter}" />
            <select id="stock-category-filter">
              <option value="todas">Todas as categorias</option>
              ${categories
                .map((category) => `<option value="${escapeHtml(category)}" ${inventoryCategoryFilter === category ? "selected" : ""}>${escapeHtml(category)}</option>`)
                .join("")}
            </select>
          </div>
          <div class="table-wrap">
            <table>
              <thead><tr><th>Produto</th><th>Categoria</th><th>Código</th><th>Estoque</th><th>Mínimo</th><th>Data de validade</th><th>Dias restantes</th><th>Preço atual</th><th>Status</th></tr></thead>
              <tbody>
                ${filteredProducts
                  .map((product) => {
                    const validity = productValidity(product);
                    const discount = productDiscountPercent(product);
                    return `
                      <tr>
                        <td>${escapeHtml(product.name)}</td>
                        <td>${escapeHtml(product.category)}</td>
                        <td>${escapeHtml(product.barcode || "Sem código")}</td>
                        <td>${product.stock}</td>
                        <td>${product.minStock}</td>
                        <td>${formatExpirationDate(product.expirationDate)}</td>
                        <td><span class="badge ${validity.tone === "neutral" ? "success" : validity.tone}">${validity.label}</span></td>
                        <td>${money(effectiveProductPrice(product))}${discount ? `<br><small>${discount}% off</small>` : ""}</td>
                        <td><span class="badge ${product.stock <= product.minStock ? "danger" : "success"}">${product.stock <= product.minStock ? "baixo" : "ok"}</span></td>
                      </tr>
                    `;
                  })
                  .join("")}
              </tbody>
            </table>
          </div>
        </section>

        <section class="panel">
          <div class="section-head">
            <div>
              <span class="eyebrow">Histórico</span>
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
                        <td>${escapeHtml(item.reason)}</td>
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
