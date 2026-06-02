import { openStripeCustomerPortal, startStripeCheckout, syncCurrentSubscriptionStatus } from "../billingApi.js";
import { loadState } from "../store.js";
import { currentPlan, money, planLimitText, planPrice, planRules, toast } from "../utils.js";

const statusLabels = {
  trial: "Teste grátis",
  active: "Ativo",
  past_due: "Pagamento pendente",
  canceled: "Cancelado",
  blocked: "Bloqueado",
};

const planFeatures = {
  starter: ["150 produtos", "2 usuários", "1 empresa", "Vendas e estoque", "Clientes e caixa", "Leitor de código"],
  professional: ["300 produtos", "5 usuários", "1 empresa", "Fiado e contas a receber", "Relatórios", "Fornecedores e fiscal preparado"],
  premium: ["Produtos ilimitados", "Usuários ilimitados", "Várias empresas", "Auditoria avançada", "Suporte prioritário"],
};

let syncedSubscriptionCompanyId = "";

function trialInfo(settings) {
  const createdAt = new Date(settings.companyCreatedAt || Date.now());
  const trialDays = 15;
  const endsAt = new Date(createdAt.getTime() + trialDays * 24 * 60 * 60 * 1000);
  const daysLeft = Math.max(0, Math.ceil((endsAt - new Date()) / (24 * 60 * 60 * 1000)));
  return { endsAt, daysLeft, trialDays };
}

function statusTone(status) {
  if (status === "canceling") return "warning";
  if (status === "active") return "success";
  if (status === "trial") return "warning";
  return "danger";
}

function subscriptionDisplayStatus(settings) {
  if (settings.subscriptionStatus === "active" && settings.subscriptionCancelAtPeriodEnd) return "canceling";
  return settings.subscriptionStatus || "trial";
}

function dateOnly(value) {
  if (!value) return "";
  return new Intl.DateTimeFormat("pt-BR").format(new Date(value));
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
  const companyLimit = rules.maxCompanies;
  const companyCount = Math.max(1, state.companies?.length || 1);
  return (
    (productLimit === Infinity || state.products.length <= productLimit) &&
    (userLimit === Infinity || state.users.length <= userLimit) &&
    (companyLimit === Infinity || companyCount <= companyLimit)
  );
}

function planCard(key, activePlan, state, status) {
  const plan = planRules[key];
  const active = key === activePlan;
  const canFit = planCanFitUsage(key, state);
  const paidActivePlan = active && status === "active";
  const buttonText = paidActivePlan ? "Plano atual" : canFit ? `Assinar ${plan.label}` : "Uso acima do limite";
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
      <button class="button ${paidActivePlan ? "ghost" : "soft"} wide" type="button" data-select-subscription-plan="${key}" ${paidActivePlan ? "disabled" : ""}>
        ${buttonText}
      </button>
      ${!paidActivePlan && canFit ? '<small class="muted">Inclui 15 dias grátis.</small>' : ""}
      ${!canFit && !active ? '<small class="muted">Reduza produtos/usuários antes de mudar para este plano.</small>' : ""}
    </article>
  `;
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
      button.textContent = "Abrindo pagamento...";

      const result = await startStripeCheckout(plan);

      button.disabled = false;
      button.textContent = originalText;

      if (!result.ok) {
        toast(result.message, "danger");
        return;
      }
    });
  });

  document.querySelectorAll("[data-open-billing-portal]").forEach((button) => {
    button.addEventListener("click", async () => {
      const originalText = button.textContent;
      button.disabled = true;
      button.textContent = "Abrindo...";

      const result = await openStripeCustomerPortal();

      button.disabled = false;
      button.textContent = originalText;

      if (!result.ok) {
        toast(result.message, "danger");
      }
    });
  });
}

function syncSubscriptionInBackground(state) {
  const companyId = state.settings.companyId;
  if (!companyId || syncedSubscriptionCompanyId === companyId) return;
  syncedSubscriptionCompanyId = companyId;
  syncCurrentSubscriptionStatus().then((result) => {
    if (!result.ok) console.warn("Falha ao sincronizar assinatura em segundo plano:", result.message);
  });
}

function subscriptionNoteText({ displayStatus, status, cancelDate, trial, settings }) {
  if (displayStatus === "canceling") {
    return `Seu plano continua ativo até ${dateOnly(cancelDate)}. Depois dessa data, novos cadastros e vendas ficarão bloqueados até reativar a assinatura.`;
  }

  if (status === "trial") {
    return `Teste grátis iniciado em ${new Intl.DateTimeFormat("pt-BR").format(new Date(settings.companyCreatedAt))}. Escolha um plano para continuar usando o ESTOQ depois do período gratuito.`;
  }

  if (status === "canceled") {
    return "Assinatura cancelada. Escolha um plano para reativar o acesso completo da empresa.";
  }

  if (status === "past_due") {
    return "Existe uma pendência no pagamento. Regularize para manter o acesso completo da empresa.";
  }

  if (status === "blocked") {
    return "O acesso está temporariamente bloqueado. Regularize a assinatura para continuar usando.";
  }

  return "A assinatura da empresa está ativa e será atualizada automaticamente.";
}

export function renderSubscription() {
  const state = loadState();
  const activePlan = currentPlan(state);
  const settings = state.settings;
  const status = settings.subscriptionStatus || "trial";
  const displayStatus = subscriptionDisplayStatus(settings);
  const cancelDate = settings.subscriptionCancelAt || settings.stripeCurrentPeriodEnd || "";
  const trial = trialInfo(settings);
  const productLimit = planLimitText(state, "maxProducts");
  const userLimit = planLimitText(state, "maxUsers");
  const companyLimit = planLimitText(state, "maxCompanies");
  const companyCount = Math.max(1, state.companies?.length || 1);
  const productPercent = productLimit === "ilimitado" ? 8 : (state.products.length / Number(productLimit || 1)) * 100;
  const userPercent = userLimit === "ilimitado" ? 8 : (state.users.length / Number(userLimit || 1)) * 100;
  const companyPercent = companyLimit === "ilimitado" ? 8 : (companyCount / Number(companyLimit || 1)) * 100;
  queueMicrotask(wireSubscription);
  queueMicrotask(() => syncSubscriptionInBackground(state));

  return `
    <div class="subscription-page">
      <section class="subscription-hero">
        <div>
          <span class="eyebrow">Minha assinatura</span>
          <h2>${settings.companyName}</h2>
          <p>Controle o plano da empresa, limites de uso e status da assinatura sem misturar com os ajustes operacionais.</p>
        </div>
        <div class="subscription-status">
          <span class="badge ${statusTone(displayStatus)}">${displayStatus === "canceling" ? "Cancelamento agendado" : statusLabels[status] || status}</span>
          <strong>${planRules[activePlan].label}</strong>
          <small>${displayStatus === "canceling" ? `Ativo até ${dateOnly(cancelDate)}` : status === "trial" ? `${trial.daysLeft} dia(s) restantes do teste grátis` : "Assinatura da empresa"}</small>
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
          ${usageBar("Empresas", companyCount, companyLimit, companyPercent)}
          <div class="subscription-note">
            <strong>Status: ${displayStatus === "canceling" ? "Cancelamento agendado" : statusLabels[status] || status}</strong>
            <p>${subscriptionNoteText({ displayStatus, status, cancelDate, trial, settings })}</p>
          </div>
        </article>

        <article class="panel subscription-action">
          <span class="eyebrow">Pagamento seguro</span>
          <h2>${status === "active" ? "Gerenciar assinatura" : "Pagamento seguro"}</h2>
          <p>${status === "active" ? "Veja faturas, atualize a forma de pagamento ou altere o cancelamento em uma tela segura." : "O pagamento abre fora do sistema, em uma tela segura. Depois da confirmação, o plano da empresa é atualizado automaticamente."}</p>
          ${
            status === "active"
              ? `<button class="button primary wide" type="button" data-open-billing-portal>${displayStatus === "canceling" ? "Reativar ou gerenciar plano" : "Cancelar ou gerenciar plano"}</button>`
              : `<button class="button primary wide" type="button" data-select-subscription-plan="${activePlan}">Assinar ${planRules[activePlan].label}</button>`
          }
        </article>
      </section>

      <section class="subscription-plans">
        ${Object.keys(planRules).map((key) => planCard(key, activePlan, state, status)).join("")}
      </section>
    </div>
  `;
}
