import Stripe from "https://esm.sh/stripe@14?target=denonext";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { requiredEnv, siteUrl, supabasePublishableKey } from "../_shared/env.ts";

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
      return jsonResponse({ error: "Esta empresa ainda não possui cliente na Stripe." }, 400);
    }

    const baseUrl = siteUrl(request);
    const portalSession = await stripe.billingPortal.sessions.create({
      customer: company.stripe_customer_id,
      return_url: `${baseUrl}/#/subscription`,
    });

    return jsonResponse({ url: portalSession.url });
  } catch (error) {
    console.error("create-portal-session error", error);
    return jsonResponse({ error: error.message || "Não foi possível abrir o portal da Stripe." }, 500);
  }
});
