import Stripe from "npm:stripe@14.25.0";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import {
  appUrl,
  normalizePlan,
  priceIdForPlan,
  requiredEnv,
  stripeCancelUrl,
  stripeSuccessUrl,
  supabaseAdminKey,
  supabasePublishableKey,
} from "../_shared/env.ts";
import { logEvent } from "../_shared/logger.ts";

const stripe = new Stripe(requiredEnv("STRIPE_SECRET_KEY"));
const TRIAL_DAYS = Number(Deno.env.get("STRIPE_TRIAL_DAYS") || 15);

function bearerToken(request: Request) {
  const header = request.headers.get("authorization") || "";
  return header.toLowerCase().startsWith("bearer ") ? header.slice(7) : "";
}

async function createStripeCustomer({ user, company, companyId }: { user: { id: string; email?: string | null }; company: { name?: string | null }; companyId: string }) {
  return stripe.customers.create({
    email: user.email || undefined,
    name: company.name || user.email || "Cliente ESTOQ",
    metadata: {
      company_id: companyId,
      owner_user_id: user.id,
      owner_email: user.email || "",
    },
  });
}

async function validStripeCustomerId(customerId: string) {
  if (customerId) {
    try {
      const customer = await stripe.customers.retrieve(customerId);
      if (!customer.deleted) return customer.id;
    } catch (error) {
      if ((error as { code?: string })?.code !== "resource_missing") throw error;
    }
  }

  return "";
}

async function ownerStripeCustomerSnapshot({
  user,
  companyId,
  supabaseUser,
}: {
  user: { id: string; email?: string | null };
  companyId: string;
  supabaseUser: ReturnType<typeof createClient>;
}) {
  const { data } = await supabaseUser
    .from("company_users")
    .select(
      "company:company_id(id, plan, subscription_status, trial_ends_at, stripe_customer_id, stripe_subscription_id, stripe_price_id, stripe_current_period_end, stripe_cancel_at_period_end, stripe_cancel_at, stripe_canceled_at)"
    )
    .eq("user_id", user.id)
    .eq("role", "owner")
    .eq("active", true);

  const ownedCompanies = (data || [])
    .map((row) => (Array.isArray(row.company) ? row.company[0] : row.company))
    .filter((item) => item?.id && item.id !== companyId && item.stripe_customer_id);

  for (const ownedCompany of ownedCompanies) {
    const customerId = await validStripeCustomerId(ownedCompany.stripe_customer_id || "");
    if (customerId) return { ...ownedCompany, stripe_customer_id: customerId };
  }

  return null;
}

async function ensureStripeCustomer({ customerId, user, company, companyId, supabaseUser, supabaseAdmin }: { customerId: string; user: { id: string; email?: string | null }; company: { name?: string | null }; companyId: string; supabaseUser: ReturnType<typeof createClient>; supabaseAdmin: ReturnType<typeof createClient> }) {
  const validCustomerId = await validStripeCustomerId(customerId);
  if (validCustomerId) return validCustomerId;

  const ownerCustomer = await ownerStripeCustomerSnapshot({ user, companyId, supabaseUser });
  if (ownerCustomer?.stripe_customer_id) {
    await supabaseAdmin
      .from("companies")
      .update({
        plan: ownerCustomer.plan || undefined,
        subscription_status: ownerCustomer.subscription_status || undefined,
        trial_ends_at: ownerCustomer.trial_ends_at || null,
        stripe_customer_id: ownerCustomer.stripe_customer_id,
        stripe_subscription_id: ownerCustomer.stripe_subscription_id || null,
        stripe_price_id: ownerCustomer.stripe_price_id || null,
        stripe_current_period_end: ownerCustomer.stripe_current_period_end || null,
        stripe_cancel_at_period_end: Boolean(ownerCustomer.stripe_cancel_at_period_end),
        stripe_cancel_at: ownerCustomer.stripe_cancel_at || null,
        stripe_canceled_at: ownerCustomer.stripe_canceled_at || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", companyId);

    return ownerCustomer.stripe_customer_id;
  }

  const customer = await createStripeCustomer({ user, company, companyId });
  await supabaseAdmin
    .from("companies")
    .update({
      stripe_customer_id: customer.id,
      stripe_subscription_id: null,
      stripe_checkout_session_id: null,
      stripe_current_period_end: null,
      stripe_cancel_at_period_end: false,
      stripe_cancel_at: null,
      stripe_canceled_at: null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", companyId);

  return customer.id;
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (request.method !== "POST") {
    return jsonResponse({ error: "Método não permitido." }, 405);
  }

  try {
    const token = bearerToken(request);
    if (!token) return jsonResponse({ error: "Faça login para assinar um plano." }, 401);

    const supabaseUser = createClient(requiredEnv("SUPABASE_URL"), supabasePublishableKey(), {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
    });
    const supabaseAdmin = createClient(requiredEnv("SUPABASE_URL"), supabaseAdminKey(), {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const {
      data: { user },
      error: userError,
    } = await supabaseUser.auth.getUser(token);

    if (userError || !user) {
      return jsonResponse({ error: "Sessão inválida. Entre novamente." }, 401);
    }

    const { plan, companyId: requestedCompanyId } = await request.json();
    const selectedPlan = normalizePlan(plan);
    const priceId = priceIdForPlan(selectedPlan);

    if (!priceId) {
      return jsonResponse({ error: "Plano ou empresa inválidos para assinatura." }, 400);
    }

    let companyId = requestedCompanyId || "";
    let { data: membership, error: membershipError } = await supabaseUser
      .from("company_users")
      .select("role, active, company:company_id(id, name, owner_name, stripe_customer_id, stripe_subscription_id, subscription_status)")
      .eq("company_id", companyId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (!membership && user.email) {
      const fallback = await supabaseUser
        .from("company_users")
        .select("role, active, user_id, company:company_id(id, name, owner_name, stripe_customer_id, stripe_subscription_id, subscription_status)")
        .eq("company_id", companyId)
        .ilike("email", user.email)
        .maybeSingle();

      membership = fallback.data;
      membershipError = fallback.error;

      if (membership?.active && !membership.user_id) {
        await supabaseUser.from("company_users").update({ user_id: user.id }).eq("company_id", companyId).ilike("email", user.email);
      }
    }

    if (!membership) {
      const fallback = await supabaseUser
        .from("company_users")
        .select("company_id, role, active, company:company_id(id, name, owner_name, stripe_customer_id, stripe_subscription_id, subscription_status)")
        .eq("user_id", user.id)
        .eq("role", "owner")
        .eq("active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      membership = fallback.data;
      membershipError = fallback.error;
      companyId = fallback.data?.company_id || companyId;
    }

    if (!membership && user.email) {
      const fallback = await supabaseUser
        .from("company_users")
        .select("company_id, role, active, user_id, company:company_id(id, name, owner_name, stripe_customer_id, stripe_subscription_id, subscription_status)")
        .ilike("email", user.email)
        .eq("role", "owner")
        .eq("active", true)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      membership = fallback.data;
      membershipError = fallback.error;
      companyId = fallback.data?.company_id || companyId;

      if (membership?.active && !membership.user_id && companyId) {
        await supabaseUser.from("company_users").update({ user_id: user.id }).eq("company_id", companyId).ilike("email", user.email);
      }
    }

    const company = Array.isArray(membership?.company) ? membership?.company[0] : membership?.company;

    if (membershipError || !membership?.active || !company) {
      return jsonResponse(
        {
          error: `Este login (${user.email || "sem e-mail"}) não está vinculado como proprietário desta empresa. Saia e entre com o e-mail usado para criar a empresa.`,
        },
        403
      );
    }

    if (membership.role !== "owner") {
      return jsonResponse({ error: "Somente o proprietário pode assinar ou trocar plano." }, 403);
    }

    const customerId = await ensureStripeCustomer({
      customerId: company.stripe_customer_id || "",
      user,
      company,
      companyId,
      supabaseUser,
      supabaseAdmin,
    });

    if (company.stripe_subscription_id && ["active", "trial", "past_due"].includes(company.subscription_status || "")) {
      const portalSession = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: `${appUrl(request)}/#/subscription`,
      });

      return jsonResponse({ url: portalSession.url, portal: true });
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: stripeSuccessUrl(request),
      cancel_url: stripeCancelUrl(request),
      client_reference_id: companyId,
      allow_promotion_codes: true,
      locale: "pt-BR",
      metadata: {
        company_id: companyId,
        owner_user_id: user.id,
        owner_email: user.email || "",
        plan: selectedPlan,
        selected_plan: selectedPlan,
      },
      subscription_data: {
        trial_period_days: TRIAL_DAYS,
        metadata: {
          company_id: companyId,
          owner_user_id: user.id,
          owner_email: user.email || "",
          plan: selectedPlan,
          selected_plan: selectedPlan,
        },
      },
    });

    await supabaseAdmin
      .from("companies")
      .update({
        plan: selectedPlan,
        stripe_checkout_session_id: session.id,
        stripe_price_id: priceId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", companyId);

    return jsonResponse({ url: session.url });
  } catch (error) {
    logEvent("error", "create_checkout_session_failed", { error });
    return jsonResponse({ error: error.message || "Não foi possível criar o Checkout." }, 500);
  }
});
