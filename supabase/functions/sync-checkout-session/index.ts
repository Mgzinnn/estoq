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

function companySyncFilters(companyId: string, subscriptionId?: string, customerId?: string) {
  const filters = [`id.eq.${companyId}`];
  if (subscriptionId) filters.push(`stripe_subscription_id.eq.${subscriptionId}`);
  if (customerId) filters.push(`stripe_customer_id.eq.${customerId}`);
  return filters.join(",");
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
    if (!token) return jsonResponse({ error: "Faça login para sincronizar a assinatura." }, 401);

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

    const { sessionId } = await request.json();
    if (!sessionId) return jsonResponse({ error: "Sessão de pagamento não informada." }, 400);

    const checkoutSession = await stripe.checkout.sessions.retrieve(sessionId, {
      expand: ["subscription", "subscription.items.data.price"],
    });

    const subscription = typeof checkoutSession.subscription === "string" ? null : checkoutSession.subscription;
    const subscriptionId = objectId(checkoutSession.subscription);
    const priceId = subscription?.items?.data?.[0]?.price?.id || "";
    const companyId = checkoutSession.metadata?.company_id || checkoutSession.client_reference_id || "";
    const currentPeriodEnd = subscription?.current_period_end
      ? new Date(subscription.current_period_end * 1000).toISOString()
      : null;
    const trialEndsAt = subscription?.trial_end ? new Date(subscription.trial_end * 1000).toISOString() : null;
    const cancelAt = subscription?.cancel_at ? new Date(subscription.cancel_at * 1000).toISOString() : null;
    const canceledAt = subscription?.canceled_at ? new Date(subscription.canceled_at * 1000).toISOString() : null;

    if (!companyId) {
      return jsonResponse({ error: "Pagamento sem empresa vinculada." }, 400);
    }

    const { data: membership, error: membershipError } = await supabaseUser
      .from("company_users")
      .select("role, active")
      .eq("company_id", companyId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (membershipError || !membership?.active || membership.role !== "owner") {
      return jsonResponse({ error: "Somente o proprietário pode sincronizar a assinatura." }, 403);
    }

    const plan = normalizePlan(planForPriceId(priceId) || checkoutSession.metadata?.selected_plan || checkoutSession.metadata?.plan);
    const payload: Record<string, unknown> = {
      stripe_customer_id: objectId(checkoutSession.customer) || null,
      stripe_subscription_id: subscriptionId || null,
      stripe_price_id: priceId || null,
      stripe_checkout_session_id: checkoutSession.id,
      trial_ends_at: trialEndsAt,
      stripe_current_period_end: currentPeriodEnd,
      stripe_cancel_at_period_end: Boolean(subscription?.cancel_at_period_end),
      stripe_cancel_at: cancelAt,
      stripe_canceled_at: canceledAt,
      subscription_status: subscriptionStatus(subscription?.status),
      updated_at: new Date().toISOString(),
    };

    if (plan) payload.plan = plan;

    const { error } = await supabaseAdmin
      .from("companies")
      .update(payload)
      .or(companySyncFilters(companyId, subscriptionId, objectId(checkoutSession.customer)));
    if (error) throw error;

    return jsonResponse({
      ok: true,
      companyId,
      subscriptionId,
      customerId: payload.stripe_customer_id,
      priceId,
      checkoutSessionId: checkoutSession.id,
      status: payload.subscription_status,
      cancelAtPeriodEnd: payload.stripe_cancel_at_period_end,
      cancelAt,
      canceledAt,
      currentPeriodEnd,
      plan,
    });
  } catch (error) {
    logEvent("error", "sync_checkout_session_failed", { error });
    return jsonResponse({ error: error.message || "Não foi possível sincronizar a assinatura." }, 500);
  }
});
