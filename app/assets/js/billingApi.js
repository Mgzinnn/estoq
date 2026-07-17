import { currentUser, ensureSupabaseClient, supabase } from "./auth.js";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./supabaseConfig.js";
import { loadState, updateState } from "./store.js";

async function invokeBillingFunction(functionName, body = {}) {
  await ensureSupabaseClient();
  if (!supabase) {
    return { ok: false, message: "O serviço não carregou. Verifique a internet e tente novamente." };
  }

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (!session?.access_token) {
    return { ok: false, message: "Sua sessão expirou. Saia e entre novamente para assinar." };
  }

  const response = await fetch(`${SUPABASE_URL}/functions/v1/${functionName}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_PUBLISHABLE_KEY,
      Authorization: `Bearer ${session.access_token}`,
    },
    body: JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    return { ok: false, message: data.error || data.message || "Não foi possível iniciar o pagamento." };
  }

  return { ok: true, data };
}

async function resolveBillingCompanyId(session) {
  const stateCompanyId = loadState().settings.companyId;
  const userId = session?.user?.id;
  const email = session?.user?.email;

  if (!userId && !email) return stateCompanyId;

  let memberships = [];
  if (userId) {
    const { data } = await supabase
      .from("company_users")
      .select(
        `
          company_id,
          role,
          active,
          company:company_id (
            stripe_customer_id,
            stripe_subscription_id
          )
        `
      )
      .eq("user_id", userId)
      .eq("active", true);
    memberships = data || [];
  }

  if (!memberships.length && email) {
    const { data } = await supabase
      .from("company_users")
      .select(
        `
          company_id,
          role,
          active,
          company:company_id (
            stripe_customer_id,
            stripe_subscription_id
          )
        `
      )
      .ilike("email", email)
      .eq("active", true);
    memberships = data || [];
  }

  const ownerMemberships = memberships.filter((membership) => membership.role === "owner");
  const subscribedOwner = ownerMemberships.find((membership) => {
    const company = Array.isArray(membership.company) ? membership.company[0] : membership.company;
    return company?.stripe_subscription_id;
  });
  const billedOwner = ownerMemberships.find((membership) => {
    const company = Array.isArray(membership.company) ? membership.company[0] : membership.company;
    return company?.stripe_customer_id;
  });
  const selectedOwner = ownerMemberships.find((membership) => membership.company_id === stateCompanyId);
  return subscribedOwner?.company_id || billedOwner?.company_id || selectedOwner?.company_id || ownerMemberships[0]?.company_id || memberships[0]?.company_id || stateCompanyId;
}

export async function startStripeCheckout(plan) {
  await currentUser();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const companyId = await resolveBillingCompanyId(session);
  if (!companyId) return { ok: false, message: "Empresa não encontrada para assinatura." };

  const result = await invokeBillingFunction("create-checkout-session", {
    plan,
    companyId,
  });

  if (!result.ok) return result;

  const checkoutUrl = result.data?.url;
  if (!checkoutUrl) {
    return { ok: false, message: "Não foi possível abrir o pagamento agora." };
  }

  window.location.href = checkoutUrl;
  return { ok: true };
}

export async function openStripeCustomerPortal() {
  await currentUser();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const companyId = await resolveBillingCompanyId(session);
  if (!companyId) return { ok: false, message: "Empresa não encontrada para gerenciar assinatura." };

  const result = await invokeBillingFunction("create-portal-session", {
    companyId,
  });

  if (!result.ok) return result;

  const portalUrl = result.data?.url;
  if (!portalUrl) {
    return { ok: false, message: "Não foi possível abrir o gerenciamento da assinatura agora." };
  }

  window.location.href = portalUrl;
  return { ok: true };
}

export async function syncCurrentSubscriptionStatus() {
  await currentUser();
  if (loadState().settings.demoAccess) {
    return { ok: true, data: { status: "active", plan: "premium", demoAccess: true } };
  }
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const companyId = await resolveBillingCompanyId(session);
  if (!companyId) return { ok: false, message: "Empresa não encontrada para atualizar assinatura." };

  const result = await invokeBillingFunction("sync-subscription-status", {
    companyId,
  });

  if (!result.ok) return result;
  if (result.data) {
    updateState((state) => {
      if (result.data.plan) state.settings.plan = result.data.plan;
      if (result.data.status) state.settings.subscriptionStatus = result.data.status;
      state.settings.stripeSubscriptionId = result.data.subscriptionId || state.settings.stripeSubscriptionId || "";
      state.settings.stripeCustomerId = result.data.customerId || state.settings.stripeCustomerId || "";
      state.settings.stripePriceId = result.data.priceId || state.settings.stripePriceId || "";
      state.settings.stripeCheckoutSessionId = result.data.checkoutSessionId || state.settings.stripeCheckoutSessionId || "";
      state.settings.subscriptionCancelAtPeriodEnd = Boolean(result.data.cancelAtPeriodEnd);
      state.settings.subscriptionCancelAt = result.data.cancelAt || "";
      state.settings.subscriptionCanceledAt = result.data.canceledAt || "";
      state.settings.stripeCurrentPeriodEnd = result.data.currentPeriodEnd || "";
    });
  }

  return { ok: true, data: result.data };
}

export async function syncStripeCheckoutSession(sessionId) {
  if (!sessionId) return { ok: false, message: "Sessão de pagamento não encontrada." };

  const result = await invokeBillingFunction("sync-checkout-session", {
    sessionId,
  });

  if (!result.ok) return result;
  if (result.data) {
    updateState((state) => {
      if (result.data.plan) state.settings.plan = result.data.plan;
      if (result.data.status) state.settings.subscriptionStatus = result.data.status;
      state.settings.stripeSubscriptionId = result.data.subscriptionId || state.settings.stripeSubscriptionId || "";
      state.settings.stripeCustomerId = result.data.customerId || state.settings.stripeCustomerId || "";
      state.settings.stripePriceId = result.data.priceId || state.settings.stripePriceId || "";
      state.settings.stripeCheckoutSessionId = result.data.checkoutSessionId || state.settings.stripeCheckoutSessionId || "";
      state.settings.subscriptionCancelAtPeriodEnd = Boolean(result.data.cancelAtPeriodEnd);
      state.settings.subscriptionCancelAt = result.data.cancelAt || "";
      state.settings.subscriptionCanceledAt = result.data.canceledAt || "";
      state.settings.stripeCurrentPeriodEnd = result.data.currentPeriodEnd || "";
    });
  }
  return { ok: true, data: result.data };
}
