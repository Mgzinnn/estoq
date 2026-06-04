import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const read = (file) => fs.readFileSync(path.join(root, file), "utf8");
const exists = (file) => fs.existsSync(path.join(root, file));

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const migration = read("supabase/migrations/037_production_hardening.sql");
assert(migration.includes("trial_ends_at"), "A migração precisa criar/controlar trial_ends_at.");
assert(migration.includes("private.is_subscription_writable"), "A migração precisa reforçar bloqueio de assinatura.");
assert(migration.includes("products_supplier_id"), "A migração precisa incluir índices de FKs críticos.");

const auth = read("assets/js/auth.js");
const companyApi = read("assets/js/companyApi.js");
const settingsView = read("assets/js/views/settingsView.js");
const saleView = read("assets/js/views/saleView.js");
assert(!auth.includes("cancellation_password"), "auth.js não deve buscar senha de cancelamento.");
assert(!companyApi.includes("cancellation_password"), "companyApi.js não deve expor senha de cancelamento.");
assert(!settingsView.includes("cancellationPassword"), "Ajustes não devem salvar senha de cancelamento.");
assert(!saleView.includes("state.settings.cancellationPassword"), "Venda não deve validar senha sensível no navegador.");

const index = read("index.html");
assert(!index.includes("app.bundle.js"), "index.html não deve carregar bundle antigo.");
assert(!exists("assets/js/app.bundle.js"), "Bundle antigo app.bundle.js deve ser removido.");

const vercel = read("vercel.json");
assert(vercel.includes("Content-Security-Policy"), "vercel.json precisa de CSP.");
assert(vercel.includes("Permissions-Policy"), "vercel.json precisa permitir câmera de forma explícita.");
assert(vercel.includes("/termos"), "Páginas legais precisam estar roteadas.");

const webhook = read("supabase/functions/stripe-webhook/index.ts");
assert(webhook.includes("constructEventAsync"), "Webhook precisa validar assinatura da Stripe.");
assert(webhook.includes("trial_ends_at"), "Webhook precisa salvar fim do teste grátis.");

const checkout = read("supabase/functions/create-checkout-session/index.ts");
assert(checkout.includes('mode: "subscription"'), "Checkout precisa usar assinatura recorrente.");
assert(checkout.includes("trial_period_days"), "Checkout precisa configurar teste grátis.");

console.log("Production checks passed.");
