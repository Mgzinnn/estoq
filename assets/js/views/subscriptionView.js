import { updateCompanyPlanInSupabase } from "../companyApi.js";
import { savePlanFeedbackToSupabase } from "../feedbackApi.js";
import { loadState } from "../store.js";
import { currentPlan, formData, money, planLimitText, planPrice, planRules, toast } from "../utils.js";

const statusLabels = {
  trial: "Teste",
  active: "Ativo",
  past_due: "Pagamento pendente",
  canceled: "Cancelado",
  blocked: "Bloqueado",
};

const planFeatures = {
  starter: ["150 produtos", "2 usuários", "Vendas e estoque", "Clientes e caixa", "Leitor de código"],
  professional: ["300 produtos", "5 usuários", "Fiado e contas a receber", "Relatórios", "Fornecedores e fiscal preparado"],
  premium: ["Produtos ilimitados", "Usuários ilimitados", "Várias empresas", "Auditoria avançada", "Suporte prioritário"],
};

function trialInfo(settings) {
  const createdAt = new Date(settings.companyCreatedAt || Date.now());
  const trialDays = 14;
  const endsAt = new Date(createdAt.getTime() + trialDays * 24 * 60 * 60 * 1000);
  const daysLeft = Math.max(0, Math.ceil((endsAt - new Date()) / (24 * 60 * 60 * 1000)));
  return { endsAt, daysLeft, trialDays };
}

function statusTone(status) {
  if (status === "active") return "success";
  if (status === "trial") return "warning";
  return "danger";
}

function usageBar(label, current, limitText, percent) {
  return `
    <div class="usage-line">
      <div>
        <strong>${label}</strong>
        <span>${current}/${limitText}</span>
      </div>
      <div class="usage-track"><span style="width:${Math.min(percent, 100)}%"></span></div>
    </div>
  `;
}

function planCanFitUsage(plan, state) {
  const rules = planRules[plan];
  const productLimit = rules.maxProducts;
  const userLimit = rules.maxUsers;
  return (productLimit === Infinity || state.products.length <= productLimit) && (userLimit === Infinity || state.users.length <= userLimit);
}

function planCard(key, activePlan, state) {
  const plan = planRules[key];
  const active = key === activePlan;
  const canFit = planCanFitUsage(key, state);
  return `
    <article class="subscription-plan ${active ? "active-plan" : ""}">
      <div>
        <span class="eyebrow">${plan.tagline}</span>
        <h3>${plan.label}</h3>
        <strong>${money(planPrice(key))}<small>/mês</small></strong>
      </div>
      <ul>
        ${planFeatures[key].map((feature) => `<li>${feature}</li>`).join("")}
      </ul>
      <button class="button ${active ? "ghost" : "soft"} wide" type="button" data-select-subscription-plan="${key}">
        ${active ? "Plano atual" : canFit ? "Selecionar plano" : "Uso acima do limite"}
      </button>
      ${!canFit && !active ? '<small class="muted">Reduza produtos/usuários antes de mudar para este plano.</small>' : ""}
    </article>
  `;
}

function openPlanFeedbackModal(plan) {
  const modal = document.createElement("div");
  modal.className = "payment-modal";
  modal.innerHTML = `
    <div class="payment-panel feedback-panel">
      <span class="eyebrow">Sua opinião</span>
      <h2>Como podemos melhorar o ESTOQ?</h2>
      <p class="muted">Sua sugestáo ajuda a deixar o sistema mais simples para comércio, mercado e loja pequena.</p>
      <form id="plan-feedback-form" class="feedback-form">
        <label>O que você achou do sistema?
          <select name="rating">
            <option value="">Escolha uma nota</option>
            <option value="5">5 - Muito bom</option>
            <option value="4">4 - Bom</option>
            <option value="3">3 - Pode melhorar</option>
            <option value="2">2 - Confuso</option>
            <option value="1">1 - Ruim</option>
          </select>
        </label>
        <label>O que você mais gostou?
          <textarea name="liked" rows="3" placeholder="Ex: venda rápida, estoque, dashboard..."></textarea>
        </label>
        <label>O que precisa melhorar?
          <textarea name="improvement" rows="3" placeholder="Conte onde ficou dificil ou confuso"></textarea>
        </label>
        <label>Sugestáo de nova função
          <textarea name="suggestion" rows="3" placeholder="Ex: relatório, impressão, etiqueta, integração..."></textarea>
        </label>
        <div class="form-actions">
          <button class="button ghost" type="button" data-skip-feedback>Agora não</button>
          <button class="button primary" type="submit">Enviar sugestáo</button>
        </div>
      </form>
    </div>
  `;
  document.body.appendChild(modal);

  modal.querySelector("[data-skip-feedback]")?.addEventListener("click", () => modal.remove());
  modal.querySelector("#plan-feedback-form")?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const button = event.currentTarget.querySelector('button[type="submit"]');
    const originalText = button?.textContent || "";
    if (button) {
      button.disabled = true;
      button.textContent = "Enviando...";
    }

    const data = formData(event.currentTarget);
    const result = await savePlanFeedbackToSupabase({
      plan,
      rating: data.rating,
      liked: data.liked,
      improvement: data.improvement,
      suggestion: data.suggestion,
    });

    if (button) {
      button.disabled = false;
      button.textContent = originalText;
    }

    if (!result.ok) {
      toast(result.message, "warning");
      modal.remove();
      return;
    }

    toast("Obrigado! Sua sugestáo foi enviada.");
    modal.remove();
  });
}

function wireSubscription() {
  document.querySelectorAll("[data-select-subscription-plan]").forEach((button) => {
    button.addEventListener("click", async () => {
      const plan = button.dataset.selectSubscriptionPlan;
      const state = loadState();
      if (!planCanFitUsage(plan, state)) {
        toast("Seu uso atual está acima do limite deste plano.", "danger");
        return;
      }
      const originalText = button.textContent;
      button.disabled = true;
      button.textContent = "Atualizando...";

      const result = await updateCompanyPlanInSupabase(plan);

      button.disabled = false;
      button.textContent = originalText;

      if (!result.ok) {
        toast(result.message, "danger");
        return;
      }

      toast("Plano atualizado para preparação da assinatura.");
      openPlanFeedbackModal(plan);
      window.dispatchEvent(new CustomEvent("state:changed"));
    });
  });
}

export function renderSubscription() {
  const state = loadState();
  const activePlan = currentPlan(state);
  const settings = state.settings;
  const status = settings.subscriptionStatus || "trial";
  const trial = trialInfo(settings);
  const productLimit = planLimitText(state, "maxProducts");
  const userLimit = planLimitText(state, "maxUsers");
  const productPercent = productLimit === "ilimitado" ? 8 : (state.products.length / Number(productLimit || 1)) * 100;
  const userPercent = userLimit === "ilimitado" ? 8 : (state.users.length / Number(userLimit || 1)) * 100;
  queueMicrotask(wireSubscription);

  return `
    <div class="subscription-page">
      <section class="subscription-hero">
        <div>
          <span class="eyebrow">Minha assinatura</span>
          <h2>${settings.companyName}</h2>
          <p>Controle o plano da empresa, limites de uso e status da assinatura sem misturar com os ajustes operacionais.</p>
        </div>
        <div class="subscription-status">
          <span class="badge ${statusTone(status)}">${statusLabels[status] || status}</span>
          <strong>${planRules[activePlan].label}</strong>
          <small>${status === "trial" ? `${trial.daysLeft} dia(s) restantes do teste` : "Assinatura da empresa"}</small>
        </div>
      </section>

      <section class="subscription-grid">
        <article class="panel subscription-summary">
          <div class="section-head">
            <div>
              <span class="eyebrow">Uso atual</span>
              <h2>Limites da empresa</h2>
            </div>
          </div>
          ${usageBar("Produtos", state.products.length, productLimit, productPercent)}
          ${usageBar("Usuários", state.users.length, userLimit, userPercent)}
          <div class="subscription-note">
            <strong>Status: ${statusLabels[status] || status}</strong>
            <p>${status === "trial" ? `Teste iniciado em ${new Intl.DateTimeFormat("pt-BR").format(new Date(settings.companyCreatedAt))}. Depois, esta área fica pronta para conectar pagamento real.` : "A cobrança real será conectada depois com Mercado Pago, Asaas ou Stripe."}</p>
          </div>
        </article>

        <article class="panel subscription-action">
          <span class="eyebrow">Próximo passo</span>
          <h2>Pagamento ainda não conectado</h2>
          <p>Por enquanto esta tela organiza os planos e limites. A landing page pública de planos pode ser criada depois, separada do sistema.</p>
          <button class="button primary wide" type="button" disabled>Ativar pagamento em breve</button>
        </article>
      </section>

      <section class="subscription-plans">
        ${Object.keys(planRules).map((key) => planCard(key, activePlan, state)).join("")}
      </section>
    </div>
  `;
}
