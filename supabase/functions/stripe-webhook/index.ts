import Stripe from "https://esm.sh/stripe@14?target=denonext";
import { createClient } from "npm:@supabase/supabase-js@2";
import { jsonResponse } from "../_shared/cors.ts";
import { env, normalizePlan, planForPriceId, requiredEnv, supabaseAdminKey } from "../_shared/env.ts";
import { logEvent } from "../_shared/logger.ts";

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

function normalizedEmail(value?: string | null) {
  return String(value || "").trim().toLowerCase();
}

function timestampFromStripe(value?: number | null) {
  return value ? new Date(value * 1000).toISOString() : null;
}

async function customerSnapshot(customer: unknown) {
  const customerId = objectId(customer);
  if (!customerId) return { id: "", email: "", name: "" };

  if (typeof customer === "object" && customer && "email" in customer) {
    const record = customer as { id?: string; email?: string | null; name?: string | null; deleted?: boolean };
    if (!record.deleted) {
      return {
        id: record.id || customerId,
        email: normalizedEmail(record.email),
        name: record.name || "",
      };
    }
  }

  try {
    const stripeCustomer = await stripe.customers.retrieve(customerId);
    if (!stripeCustomer.deleted) {
      return {
        id: stripeCustomer.id,
        email: normalizedEmail(stripeCustomer.email),
        name: stripeCustomer.name || "",
      };
    }
  } catch (error) {
    logEvent("warn", "stripe_pending_customer_load_failed", { error });
  }

  return { id: customerId, email: "", name: "" };
}

async function upsertPendingSubscription(params: {
  customerEmail: string;
  customerName?: string;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  stripeCheckoutSessionId?: string;
  stripePriceId?: string;
  plan?: string;
  subscriptionStatus?: string;
  trialEndsAt?: string | null;
  currentPeriodEnd?: string | null;
  payload?: unknown;
}) {
  const customerEmail = normalizedEmail(params.customerEmail);
  if (!customerEmail) {
    logEvent("warn", "stripe_subscription_missing_company_and_email");
    return;
  }

  const payload = {
    customer_email: customerEmail,
    customer_name: params.customerName || null,
    stripe_customer_id: params.stripeCustomerId || null,
    stripe_subscription_id: params.stripeSubscriptionId || null,
    stripe_checkout_session_id: params.stripeCheckoutSessionId || null,
    stripe_price_id: params.stripePriceId || null,
    plan: params.plan || null,
    subscription_status: params.subscriptionStatus || null,
    trial_ends_at: params.trialEndsAt || null,
    current_period_end: params.currentPeriodEnd || null,
    payload: params.payload || {},
    updated_at: new Date().toISOString(),
  };

  let existingId = "";
  if (params.stripeSubscriptionId) {
    const { data } = await supabaseAdmin
      .from("stripe_pending_subscriptions")
      .select("id")
      .eq("stripe_subscription_id", params.stripeSubscriptionId)
      .maybeSingle();
    existingId = data?.id || "";
  }

  if (!existingId && params.stripeCheckoutSessionId) {
    const { data } = await supabaseAdmin
      .from("stripe_pending_subscriptions")
      .select("id")
      .eq("stripe_checkout_session_id", params.stripeCheckoutSessionId)
      .maybeSingle();
    existingId = data?.id || "";
  }

  if (existingId) {
    const { error } = await supabaseAdmin.from("stripe_pending_subscriptions").update(payload).eq("id", existingId);
    if (error) throw error;
    return;
  }

  const { error } = await supabaseAdmin.from("stripe_pending_subscriptions").insert(payload);
  if (error?.code === "23505") return;
  if (error) throw error;
}

function ownerNameFromStripe(name?: string | null, email?: string | null) {
  const trimmedName = String(name || "").trim();
  if (trimmedName) return trimmedName;
  const emailName = normalizedEmail(email).split("@")[0];
  return emailName || "Proprietario";
}

async function markPendingSubscriptionCompany(params: {
  stripeSubscriptionId?: string;
  stripeCheckoutSessionId?: string;
  companyId: string;
}) {
  const filters: string[] = [];
  if (params.stripeSubscriptionId) filters.push(`stripe_subscription_id.eq.${params.stripeSubscriptionId}`);
  if (params.stripeCheckoutSessionId) filters.push(`stripe_checkout_session_id.eq.${params.stripeCheckoutSessionId}`);
  if (!filters.length) return;

  const { error } = await supabaseAdmin
    .from("stripe_pending_subscriptions")
    .update({
      claimed_company_id: params.companyId,
      updated_at: new Date().toISOString(),
    })
    .or(filters.join(","));

  if (error) throw error;
}

async function pendingCompanyId(params: { stripeSubscriptionId?: string; stripeCheckoutSessionId?: string }) {
  if (params.stripeSubscriptionId) {
    const { data } = await supabaseAdmin
      .from("stripe_pending_subscriptions")
      .select("claimed_company_id")
      .eq("stripe_subscription_id", params.stripeSubscriptionId)
      .not("claimed_company_id", "is", null)
      .maybeSingle();
    if (data?.claimed_company_id) return data.claimed_company_id as string;
  }

  if (params.stripeCheckoutSessionId) {
    const { data } = await supabaseAdmin
      .from("stripe_pending_subscriptions")
      .select("claimed_company_id")
      .eq("stripe_checkout_session_id", params.stripeCheckoutSessionId)
      .not("claimed_company_id", "is", null)
      .maybeSingle();
    if (data?.claimed_company_id) return data.claimed_company_id as string;
  }

  return "";
}

async function ensureCompanyFromStripePurchase(params: {
  customerEmail: string;
  customerName?: string;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  stripeCheckoutSessionId?: string;
  stripePriceId?: string;
  plan?: string;
  subscriptionStatus?: string;
  trialEndsAt?: string | null;
  currentPeriodEnd?: string | null;
}) {
  const customerEmail = normalizedEmail(params.customerEmail);
  if (!customerEmail) return "";

  if (params.stripeSubscriptionId) {
    const { data } = await supabaseAdmin
      .from("companies")
      .select("id")
      .eq("stripe_subscription_id", params.stripeSubscriptionId)
      .maybeSingle();
    if (data?.id) return data.id as string;
  }

  const claimedCompanyId = await pendingCompanyId({
    stripeSubscriptionId: params.stripeSubscriptionId,
    stripeCheckoutSessionId: params.stripeCheckoutSessionId,
  });

  if (claimedCompanyId) return claimedCompanyId;

  const ownerName = ownerNameFromStripe(params.customerName, customerEmail);
  const plan = normalizePlan(planForPriceId(params.stripePriceId || "") || params.plan);
  const subscriptionStatus = params.subscriptionStatus || "active";
  const companyPayload: Record<string, unknown> = {
    owner_name: ownerName,
    plan,
    subscription_status: subscriptionStatus,
    stripe_customer_id: params.stripeCustomerId || null,
    stripe_subscription_id: params.stripeSubscriptionId || null,
    stripe_price_id: params.stripePriceId || null,
    stripe_checkout_session_id: params.stripeCheckoutSessionId || null,
    trial_ends_at: params.trialEndsAt || null,
    stripe_current_period_end: params.currentPeriodEnd || null,
    updated_at: new Date().toISOString(),
  };

  const { data: existingMember } = await supabaseAdmin
    .from("company_users")
    .select("company_id")
    .eq("email", customerEmail)
    .eq("role", "owner")
    .eq("active", true)
    .limit(1)
    .maybeSingle();

  if (existingMember?.company_id) {
    const { error } = await supabaseAdmin
      .from("companies")
      .update(companyPayload)
      .eq("id", existingMember.company_id);
    if (error) throw error;

    await markPendingSubscriptionCompany({
      stripeSubscriptionId: params.stripeSubscriptionId,
      stripeCheckoutSessionId: params.stripeCheckoutSessionId,
      companyId: existingMember.company_id,
    });

    return existingMember.company_id as string;
  }

  const { data: company, error: companyError } = await supabaseAdmin
    .from("companies")
    .insert({
      ...companyPayload,
      name: ownerName,
    })
    .select("id")
    .single();

  if (companyError) throw companyError;

  const { error: memberError } = await supabaseAdmin.from("company_users").insert({
    company_id: company.id,
    user_id: null,
    name: ownerName,
    email: customerEmail,
    role: "owner",
    active: true,
  });

  if (memberError) throw memberError;

  await markPendingSubscriptionCompany({
    stripeSubscriptionId: params.stripeSubscriptionId,
    stripeCheckoutSessionId: params.stripeCheckoutSessionId,
    companyId: company.id,
  });

  return company.id as string;
}

async function savePendingFromSubscription(subscription: Stripe.Subscription, eventPayload: unknown, checkoutSessionId = "") {
  const priceId = subscription.items?.data?.[0]?.price?.id || "";
  const customer = await customerSnapshot(subscription.customer);
  const plan = normalizePlan(planForPriceId(priceId) || subscription.metadata?.selected_plan || subscription.metadata?.plan);
  const subscriptionStatus = companyStatusFromStripe(subscription.status);
  const trialEndsAt = timestampFromStripe(subscription.trial_end);
  const currentPeriodEnd = timestampFromStripe(subscription.current_period_end);

  await upsertPendingSubscription({
    customerEmail: customer.email,
    customerName: customer.name,
    stripeCustomerId: customer.id || objectId(subscription.customer),
    stripeSubscriptionId: subscription.id,
    stripeCheckoutSessionId: checkoutSessionId,
    stripePriceId: priceId,
    plan,
    subscriptionStatus,
    trialEndsAt,
    currentPeriodEnd,
    payload: eventPayload,
  });

  await ensureCompanyFromStripePurchase({
    customerEmail: customer.email,
    customerName: customer.name,
    stripeCustomerId: customer.id || objectId(subscription.customer),
    stripeSubscriptionId: subscription.id,
    stripeCheckoutSessionId: checkoutSessionId,
    stripePriceId: priceId,
    plan,
    subscriptionStatus,
    trialEndsAt,
    currentPeriodEnd,
  });
}

async function savePendingFromCheckoutSession(
  session: Stripe.Checkout.Session,
  subscription: Stripe.Subscription | null,
  eventPayload: unknown
) {
  const customer = await customerSnapshot(session.customer);
  const email = normalizedEmail(session.customer_details?.email || session.customer_email || customer.email);
  const name = session.customer_details?.name || customer.name || "";

  if (subscription) {
    await savePendingFromSubscription(subscription, eventPayload, session.id);
    return;
  }

  await upsertPendingSubscription({
    customerEmail: email,
    customerName: name,
    stripeCustomerId: customer.id || objectId(session.customer),
    stripeSubscriptionId: objectId(session.subscription),
    stripeCheckoutSessionId: session.id,
    plan: normalizePlan(session.metadata?.selected_plan || session.metadata?.plan),
    subscriptionStatus: "active",
    payload: eventPayload,
  });

  await ensureCompanyFromStripePurchase({
    customerEmail: email,
    customerName: name,
    stripeCustomerId: customer.id || objectId(session.customer),
    stripeSubscriptionId: objectId(session.subscription),
    stripeCheckoutSessionId: session.id,
    plan: normalizePlan(session.metadata?.selected_plan || session.metadata?.plan),
    subscriptionStatus: "active",
  });
}

async function findCompanyId(subscription: Stripe.Subscription) {
  const metadataCompanyId = subscription.metadata?.company_id;
  if (metadataCompanyId) return metadataCompanyId;

  const { data: bySubscription } = await supabaseAdmin
    .from("companies")
    .select("id")
    .eq("stripe_subscription_id", subscription.id)
    .limit(1)
    .maybeSingle();

  if (bySubscription?.id) return bySubscription.id;

  const customerId = objectId(subscription.customer);
  if (!customerId) return "";

  const { data: byCustomer } = await supabaseAdmin
    .from("companies")
    .select("id")
    .eq("stripe_customer_id", customerId)
    .limit(1)
    .maybeSingle();

  return byCustomer?.id || "";
}

async function updateCompanyFromSubscription(subscription: Stripe.Subscription, fallbackCompanyId = "") {
  const priceId = subscription.items?.data?.[0]?.price?.id || "";
  const plan = normalizePlan(planForPriceId(priceId) || subscription.metadata?.selected_plan || subscription.metadata?.plan);
  const companyId = fallbackCompanyId || (await findCompanyId(subscription));
  const currentPeriodEnd = subscription.current_period_end
    ? new Date(subscription.current_period_end * 1000).toISOString()
    : null;
  const trialEndsAt = subscription.trial_end ? new Date(subscription.trial_end * 1000).toISOString() : null;
  const cancelAt = subscription.cancel_at ? new Date(subscription.cancel_at * 1000).toISOString() : null;
  const canceledAt = subscription.canceled_at ? new Date(subscription.canceled_at * 1000).toISOString() : null;

  if (!companyId) {
    logEvent("warn", "stripe_subscription_missing_company", { subscriptionId: subscription.id });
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

  const filters = [`id.eq.${companyId}`];
  if (subscription.id) filters.push(`stripe_subscription_id.eq.${subscription.id}`);
  const customerId = objectId(subscription.customer);
  if (customerId) filters.push(`stripe_customer_id.eq.${customerId}`);

  const { error } = await supabaseAdmin.from("companies").update(payload).or(filters.join(","));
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
    logEvent("warn", "billing_event_insert_failed", { error });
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
    logEvent("error", "stripe_webhook_signature_failed", { error });
    return jsonResponse({ error: "Assinatura do webhook inválida." }, 400);
  }

  try {
    let companyId = "";

    if (event.type === "checkout.session.completed") {
      const session = event.data.object as Stripe.Checkout.Session;
      companyId = session.metadata?.company_id || session.client_reference_id || "";

      const subscriptionId = objectId(session.subscription);
      let subscriptionStatus = "active";
      let subscription: Stripe.Subscription | null = null;
      if (subscriptionId) {
        try {
          subscription = await stripe.subscriptions.retrieve(subscriptionId, {
            expand: ["items.data.price"],
          });
          subscriptionStatus = companyStatusFromStripe(subscription.status);
          if (companyId) {
            await updateCompanyFromSubscription(subscription, companyId);
          }
        } catch (error) {
          logEvent("warn", "stripe_subscription_retrieve_failed", { error });
        }
      }

      if (!companyId) {
        await savePendingFromCheckoutSession(session, subscription, event);
        await tryRecordEvent(event);
        return jsonResponse({ received: true, company_created_from_stripe: true });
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

      await tryRecordEvent(event, companyId);
    } else if (
      event.type === "customer.subscription.created" ||
      event.type === "customer.subscription.updated" ||
      event.type === "customer.subscription.deleted" ||
      event.type === "customer.subscription.trial_will_end"
    ) {
      const subscription = event.data.object as Stripe.Subscription;
      companyId = await findCompanyId(subscription);
      if (companyId) {
        await updateCompanyFromSubscription(subscription, companyId);
      } else {
        await savePendingFromSubscription(subscription, event);
        companyId = await findCompanyId(subscription);
      }
      await tryRecordEvent(event, companyId);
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
        if (companyId) {
          await updateCompanyFromSubscription(subscription, companyId);
        } else {
          await savePendingFromSubscription(subscription, event);
          companyId = await findCompanyId(subscription);
        }
        await tryRecordEvent(event, companyId);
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
    logEvent("error", "stripe_webhook_handler_failed", { error });
    return jsonResponse({ error: error.message || "Erro ao processar webhook." }, 500);
  }
});
