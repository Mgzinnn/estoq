# Stripe Checkout no ESTOQ

Funções criadas:

- `create-checkout-session`: cria a sessão segura do Stripe Checkout em modo assinatura.
- `stripe-webhook`: recebe eventos da Stripe e atualiza o plano/status da empresa no Supabase.

Segredos necessários no Supabase:

- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SIGNING_SECRET`
- `STRIPE_PRICE_STARTER`
- `STRIPE_PRICE_PROFESSIONAL`
- `STRIPE_PRICE_PREMIUM`
- `SITE_URL`
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`

Webhook na Stripe:

Use a URL:

`https://SEU_PROJECT_REF.functions.supabase.co/stripe-webhook`

Eventos recomendados:

- `checkout.session.completed`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `invoice.payment_succeeded`
- `invoice.payment_failed`
