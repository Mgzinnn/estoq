import Stripe from "https://esm.sh/stripe@14?target=denonext";
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders, jsonResponse } from "../_shared/cors.ts";
import { priceIdForPlan, requiredEnv, siteUrl, supabasePublishableKey } from "../_shared/env.ts";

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

    const {
      data: { user },
      error: userError,
    } = await supabaseUser.auth.getUser(token);

    if (userError || !user) {
      return jsonResponse({ error: "Sessão inválida. Entre novamente." }, 401);
    }

    const { plan, companyId: requestedCompanyId } = await request.json();
    const priceId = priceIdForPlan(plan);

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

    let customerId = company.stripe_customer_id || "";
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email || undefined,
        name: company.name || user.email || "Cliente ESTOQ",
        metadata: {
          company_id: companyId,
          owner_user_id: user.id,
        },
      });
      customerId = customer.id;

      await supabaseUser
        .from("companies")
        .update({
          stripe_customer_id: customerId,
          updated_at: new Date().toISOString(),
        })
        .eq("id", companyId);
    }

    if (company.stripe_subscription_id && ["active", "trial", "past_due"].includes(company.subscription_status || "")) {
      const portalSession = await stripe.billingPortal.sessions.create({
        customer: customerId,
        return_url: `${siteUrl(request)}/#/subscription`,
      });

      return jsonResponse({ url: portalSession.url, portal: true });
    }

    const baseUrl = siteUrl(request);
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${baseUrl}/#/sucesso?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${baseUrl}/#/cancelado`,
      client_reference_id: companyId,
      allow_promotion_codes: true,
      locale: "pt-BR",
      metadata: {
        company_id: companyId,
        plan,
      },
      subscription_data: {
        metadata: {
          company_id: companyId,
          plan,
        },
      },
    });

    await supabaseUser
      .from("companies")
      .update({
        stripe_checkout_session_id: session.id,
        stripe_price_id: priceId,
        updated_at: new Date().toISOString(),
      })
      .eq("id", companyId);

    return jsonResponse({ url: session.url });
  } catch (error) {
    console.error("create-checkout-session error", error);
    return jsonResponse({ error: error.message || "Não foi possível criar o Checkout." }, 500);
  }
});
