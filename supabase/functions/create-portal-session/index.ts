import Stripe from "npm:stripe@14.25.0";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { appUrl, requiredEnv, supabaseAdminKey, supabasePublishableKey } from "../_shared/env.ts";
import { logEvent } from "../_shared/logger.ts";

const stripe = new Stripe(requiredEnv("STRIPE_SECRET_KEY"));

function bearerToken(request: Request) {
  const header = request.headers.get("authorization") || "";
  return header.toLowerCase().startsWith("bearer ") ? header.slice(7) : "";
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
    if (!token) return jsonResponse({ error: "Faça login para gerenciar a assinatura." }, 401);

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
      .select("role, active, company:company_id(id, name, stripe_customer_id, subscription_status)")
      .eq("company_id", companyId)
      .eq("user_id", user.id)
      .maybeSingle();

    const company = Array.isArray(membership?.company) ? membership?.company[0] : membership?.company;

    if (membershipError || !membership?.active || membership.role !== "owner" || !company) {
      return jsonResponse({ error: "Somente o proprietário pode gerenciar a assinatura." }, 403);
    }

    if (!company.stripe_customer_id) {
      return jsonResponse({ error: "Esta empresa ainda não possui assinatura ativa para gerenciar." }, 400);
    }

    const baseUrl = appUrl(request);
    let portalSession;
    try {
      portalSession = await stripe.billingPortal.sessions.create({
        customer: company.stripe_customer_id,
        return_url: `${baseUrl}/#/subscription`,
      });
    } catch (error) {
      if ((error as { code?: string })?.code !== "resource_missing") throw error;

      await supabaseAdmin
        .from("companies")
        .update({
          stripe_customer_id: null,
          stripe_subscription_id: null,
          stripe_checkout_session_id: null,
          stripe_current_period_end: null,
          stripe_cancel_at_period_end: false,
          stripe_cancel_at: null,
          stripe_canceled_at: null,
          subscription_status: "canceled",
          updated_at: new Date().toISOString(),
        })
        .eq("id", companyId);

      return jsonResponse({ error: "Esta assinatura antiga não está mais disponível. Escolha um plano para assinar novamente." }, 400);
    }

    return jsonResponse({ url: portalSession.url });
  } catch (error) {
    logEvent("error", "create_portal_session_failed", { error });
    return jsonResponse({ error: error.message || "Não foi possível abrir o gerenciamento da assinatura." }, 500);
  }
});
