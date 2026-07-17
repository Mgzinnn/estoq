import Stripe from "npm:stripe@14.25.0";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { normalizePlan, planForPriceId, requiredEnv, supabaseAdminKey, supabasePublishableKey } from "../_shared/env.ts";
import { logEvent } from "../_shared/logger.ts";

const stripe = new Stripe(requiredEnv("STRIPE_SECRET_KEY"));

function bearerToken(request: Request) {
  const header = request.headers.get("authorization") || "";
  return header.toLowerCase().startsWith("bearer ") ? header.slice(7) : "";
}

function objectId(value: unknown) {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object" && "id" in value) return String((value as { id?: string }).id || "");
  return "";
}

function subscriptionStatus(status?: string | null) {
  if (status === "active") return "active";
  if (status === "trialing") return "trial";
  if (status === "past_due" || status === "unpaid" || status === "incomplete") return "past_due";
  if (status === "canceled") return "canceled";
  if (status === "incomplete_expired" || status === "paused") return "blocked";
  return "blocked";
}

function stripeDate(value?: number | null) {
  return value ? new Date(value * 1000).toISOString() : null;
}

function companySyncFilters(companyId: string, subscriptionId?: string, customerId?: string) {
  const filters = [`id.eq.${companyId}`];
  if (subscriptionId) filters.push(`stripe_subscription_id.eq.${subscriptionId}`);
  if (customerId) filters.push(`stripe_customer_id.eq.${customerId}`);
  return filters.join(",");
}

async function clearStaleSubscription(supabaseUser: ReturnType<typeof createClient>, supabaseAdmin: ReturnType<typeof createClient>, companyId: string) {
  const payload = {
    stripe_subscription_id: null,
    stripe_current_period_end: null,
    stripe_cancel_at_period_end: false,
    stripe_cancel_at: null,
    stripe_canceled_at: null,
    subscription_status: "canceled",
    updated_at: new Date().toISOString(),
  };

  const { data: company } = await supabaseUser
    .from("companies")
    .select("stripe_subscription_id, stripe_customer_id")
    .eq("id", companyId)
    .maybeSingle();

  const { error } = await supabaseAdmin
    .from("companies")
    .update(payload)
    .or(companySyncFilters(companyId, company?.stripe_subscription_id || "", company?.stripe_customer_id || ""));
  if (error) throw error;

  return payload;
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
    if (!token) return jsonResponse({ error: "Faça login para atualizar a assinatura." }, 401);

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

    const { companyId } = await request.json();
    if (!companyId) return jsonResponse({ error: "Empresa não informada." }, 400);

    const { data: membership, error: membershipError } = await supabaseUser
      .from("company_users")
      .select("role, active, company:company_id(id, stripe_subscription_id, demo_access)")
      .eq("company_id", companyId)
      .eq("user_id", user.id)
      .maybeSingle();

    const company = Array.isArray(membership?.company) ? membership?.company[0] : membership?.company;

    if (membershipError || !membership?.active || membership.role !== "owner" || !company) {
      return jsonResponse({ error: "Somente o proprietário pode atualizar a assinatura." }, 403);
    }

    if (company.demo_access) {
      return jsonResponse({
        ok: true,
        status: "active",
        plan: "premium",
        subscriptionId: null,
        customerId: null,
        priceId: null,
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
        cancelAt: null,
        canceledAt: null,
        demoAccess: true,
      });
    }

    if (!company.stripe_subscription_id) {
      return jsonResponse({ ok: true, status: "trial" });
    }

    let subscription;
    try {
      subscription = await stripe.subscriptions.retrieve(company.stripe_subscription_id, {
        expand: ["items.data.price"],
      });
    } catch (error) {
      if ((error as { code?: string })?.code !== "resource_missing") throw error;

      await clearStaleSubscription(supabaseUser, supabaseAdmin, companyId);

      return jsonResponse({
        ok: true,
        status: "canceled",
        plan: null,
        subscriptionId: null,
        customerId: null,
        priceId: null,
        currentPeriodEnd: null,
        cancelAtPeriodEnd: false,
        cancelAt: null,
        canceledAt: null,
      });
    }
    const priceId = subscription.items?.data?.[0]?.price?.id || "";
    const plan = normalizePlan(planForPriceId(priceId) || subscription.metadata?.selected_plan || subscription.metadata?.plan);
    const currentPeriodEnd = stripeDate(subscription.current_period_end);
    const trialEndsAt = stripeDate(subscription.trial_end);
    const cancelAt = stripeDate(subscription.cancel_at);
    const canceledAt = stripeDate(subscription.canceled_at);
    const status = subscriptionStatus(subscription.status);

    const payload: Record<string, unknown> = {
      subscription_status: status,
      stripe_customer_id: objectId(subscription.customer) || null,
      stripe_subscription_id: subscription.id,
      stripe_price_id: priceId || null,
      trial_ends_at: trialEndsAt,
      stripe_current_period_end: currentPeriodEnd,
      stripe_cancel_at_period_end: Boolean(subscription.cancel_at_period_end),
      stripe_cancel_at: cancelAt,
      stripe_canceled_at: canceledAt,
      updated_at: new Date().toISOString(),
    };

    if (plan) payload.plan = plan;

    const { error } = await supabaseAdmin
      .from("companies")
      .update(payload)
      .or(companySyncFilters(companyId, subscription.id, objectId(subscription.customer)));
    if (error) throw error;

    return jsonResponse({
      ok: true,
      status,
      plan,
      subscriptionId: subscription.id,
      customerId: objectId(subscription.customer) || null,
      priceId,
      trialEndsAt,
      currentPeriodEnd,
      cancelAtPeriodEnd: Boolean(subscription.cancel_at_period_end),
      cancelAt,
      canceledAt,
    });
  } catch (error) {
    logEvent("error", "sync_subscription_status_failed", { error });
    return jsonResponse({ error: error.message || "Não foi possível atualizar a assinatura." }, 500);
  }
});
