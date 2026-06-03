import Stripe from "https://esm.sh/stripe@14?target=denonext";
import { createClient } from "npm:@supabase/supabase-js@2";
import { jsonResponse } from "../_shared/cors.ts";
import { env, planForPriceId, requiredEnv, supabaseAdminKey } from "../_shared/env.ts";

const stripe = new Stripe(requiredEnv("STRIPE_SECRET_KEY"));

const cryptoProvider = Stripe.createSubtleCryptoProvider();

const supabaseAdmin = createClient(requiredEnv("SUPABASE_URL"), supabaseAdminKey(), {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
});

function companyStatusFromStripe(status: string) {
  if (status === "active") return "active";
  if (status === "trialing") return "trial";
  if (status === "past_due" || status === "unpaid" || status === "incomplete") return "past_due";
  if (status === "canceled") return "canceled";
  if (status === "incomplete_expired" || status === "paused") return "blocked";
  return "blocked";
}

function objectId(value: unknown) {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (typeof value === "object" && "id" in value) return String((value as { id?: string }).id || "");
  return "";
}

async function findCompanyId(subscription: Stripe.Subscription) {
  const metadataCompanyId = subscription.metadata?.company_id;
  if (metadataCompanyId) return metadataCompanyId;

  const { data: bySubscription } = await supabaseAdmin
    .from("companies")
    .select("id")
    .eq("stripe_subscription_id", subscription.id)
    .maybeSingle();

  if (bySubscription?.id) return bySubscription.id;

  const customerId = objectId(subscription.customer);
  if (!customerId) return "";

  const { data: byCustomer } = await supabaseAdmin
    .from("companies")
    .select("id")
    .eq("stripe_customer_id", customerId)
    .maybeSingle();

  return byCustomer?.id || "";
}

async function updateCompanyFromSubscription(subscription: Stripe.Subscription, fallbackCompanyId = "") {
  const priceId = subscription.items?.data?.[0]?.price?.id || "";
  const plan = subscription.metadata?.plan || planForPriceId(priceId);
  const companyId = fallbackCompanyId || (await findCompanyId(subscription));
  const currentPeriodEnd = subscription.current_period_end
    ? new Date(subscription.current_period_end * 1000).toISOString()
    : null;
  const trialEndsAt = subscription.trial_end ? new Date(subscription.trial_end * 1000).toISOString() : null;
  const cancelAt = subscription.cancel_at ? new Date(subscription.cancel_at * 1000).toISOString() : null;
  const canceledAt = subscription.canceled_at ? new Date(subscription.canceled_at * 1000).toISOString() : null;

  if (!companyId) {
    console.warn("Assinatura sem empresa vinculada.", subscription.id);
    return;
  }

  const payload: Record<string, unknown> = {
    subscription_status: companyStatusFromStripe(subscription.status),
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

  const { error } = await supabaseAdmin.from("companies").update(payload).eq("id", companyId);
  if (error) throw error;
}

async function recordEvent(event: Stripe.Event, companyId?: string) {
  const { error } = await supabaseAdmin.from("billing_events").insert({
    company_id: companyId || null,
    stripe_event_id: event.id,
    type: event.type,
    payload: event,
  });

  if (error?.code === "23505") return false;
  if (error) throw error;
  return true;
}

async function tryRecordEvent(event: Stripe.Event, companyId?: string) {
  try {
    return await recordEvent(event, companyId);
  } catch (error) {
    console.warn("Não foi possível salvar o evento de cobrança.", error);
    return true;
  }
}

Deno.serve(async (request) => {
  if (request.method !== "POST") {
    return jsonResponse({ error: "Método não permitido." }, 405);
  }

  const signature = request.headers.get("stripe-signature");
  const webhookSecret = env("STRIPE_WEBHOOK_SIGNING_SECRET", ["STRIPE_WEBHOOK_SECRET"]);

  if (!signature || !webhookSecret) {
    return jsonResponse({ error: "Webhook da Stripe não configurado." }, 400);
  }

  const body = await request.text();
  let event: Stripe.Event;

  try {
    event = await stripe.webhooks.constructEventAsync(body, signature, webhookSecret, undefined, cryptoProvider);
  } catch (error) {
    console.error("Stripe webhook signature error", error);
    return jsonResponse({ error: "Assinatura do webhook inválida." }, 400);
  }

  try {
    let companyId = "";

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      companyId = session.metadata?.company_id || session.client_reference_id || "";
      const isNewEvent = await tryRecordEvent(event, companyId);
      if (!isNewEvent) return jsonResponse({ received: true, duplicated: true });

      const subscriptionId = objectId(session.subscription);
      let subscriptionStatus = "active";
      if (subscriptionId) {
        try {
          const subscription = await stripe.subscriptions.retrieve(subscriptionId, {
            expand: ["items.data.price"],
          });
          subscriptionStatus = companyStatusFromStripe(subscription.status);
          await updateCompanyFromSubscription(subscription, companyId);
        } catch (error) {
          console.warn("Não foi possível carregar assinatura completa.", error);
        }
      }

      await supabaseAdmin
        .from("companies")
        .update({
          stripe_customer_id: objectId(session.customer) || null,
          stripe_subscription_id: subscriptionId || null,
          stripe_checkout_session_id: session.id,
          subscription_status: subscriptionStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", companyId);
    } else if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted" ||
      event.type === "customer.subscription.trial_will_end"
    ) {
      const subscription = event.data.object as Stripe.Subscription;
      companyId = await findCompanyId(subscription);
      const isNewEvent = await tryRecordEvent(event, companyId);
      if (!isNewEvent) return jsonResponse({ received: true, duplicated: true });
      await updateCompanyFromSubscription(subscription, companyId);
    } else if (
      event.type === "invoice.paid" ||
      event.type === "invoice.payment_succeeded" ||
      event.type === "invoice.payment_failed" ||
      event.type === "invoice.payment_action_required" ||
      event.type === "invoice.marked_uncollectible" ||
      event.type === "invoice.voided"
    ) {
      const invoice = event.data.object as Stripe.Invoice;
      const subscriptionId = objectId(invoice.subscription);
      if (subscriptionId) {
        const subscription = await stripe.subscriptions.retrieve(subscriptionId, {
          expand: ["items.data.price"],
        });
        companyId = await findCompanyId(subscription);
        const isNewEvent = await tryRecordEvent(event, companyId);
        if (!isNewEvent) return jsonResponse({ received: true, duplicated: true });
        await updateCompanyFromSubscription(subscription, companyId);
      } else {
        await tryRecordEvent(event);
      }
    } else if (
      event.type === "checkout.session.expired" ||
      event.type === "charge.refunded" ||
      event.type === "charge.dispute.created" ||
      event.type === "charge.dispute.closed" ||
      event.type === "refund.created" ||
      event.type === "refund.updated"
    ) {
      await tryRecordEvent(event);
    } else {
      await tryRecordEvent(event);
    }

    return jsonResponse({ received: true });
  } catch (error) {
    console.error("stripe-webhook handler error", error);
    return jsonResponse({ error: error.message || "Erro ao processar webhook." }, 500);
  }
});
