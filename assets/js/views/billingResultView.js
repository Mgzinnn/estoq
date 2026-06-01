import { syncStripeCheckoutSession } from "../billingApi.js";
import { toast } from "../utils.js";

function checkoutSessionIdFromUrl() {
  const query = window.location.hash.split("?")[1] || "";
  return new URLSearchParams(query).get("session_id") || "";
}

function wireCheckoutSync() {
  const sessionId = checkoutSessionIdFromUrl();
  const status = document.querySelector("[data-checkout-sync-status]");
  if (!sessionId) return;
  const syncKey = `estoq_checkout_synced_${sessionId}`;
  if (sessionStorage.getItem(syncKey)) return;
  sessionStorage.setItem(syncKey, "1");

  syncStripeCheckoutSession(sessionId).then((result) => {
    if (!result.ok) {
      if (status) status.textContent = "Pagamento recebido. A assinatura será ativada automaticamente em instantes.";
      toast(result.message, "warning");
      return;
    }

    if (status) status.textContent = "Assinatura ativada com sucesso.";
    toast("Assinatura ativada.");
    window.dispatchEvent(new CustomEvent("state:changed"));
  });
}

export function renderCheckoutSuccess() {
  queueMicrotask(wireCheckoutSync);
  return `
    <section class="billing-result-page">
      <article class="panel billing-result success">
        <span class="eyebrow">Pagamento recebido</span>
        <h2>Assinatura em processamento</h2>
        <p data-checkout-sync-status>Pagamento confirmado. Estamos ativando sua assinatura automaticamente.</p>
        <div class="form-actions">
          <button class="button primary" type="button" data-route="/dashboard">Ir para o início</button>
          <button class="button soft" type="button" data-route="/subscription">Ver assinatura</button>
        </div>
      </article>
    </section>
  `;
}

export function renderCheckoutCanceled() {
  return `
    <section class="billing-result-page">
      <article class="panel billing-result canceled">
        <span class="eyebrow">Pagamento cancelado</span>
        <h2>Nenhuma cobrança foi feita</h2>
        <p>Você voltou antes de finalizar o pagamento. O plano da empresa continua como estava.</p>
        <div class="form-actions">
          <button class="button primary" type="button" data-route="/subscription">Voltar aos planos</button>
          <button class="button soft" type="button" data-route="/dashboard">Ir para o início</button>
        </div>
      </article>
    </section>
  `;
}
