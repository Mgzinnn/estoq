import { supabase } from "./auth.js";
import { syncFinanceFromSupabase, syncSalesFromSupabase } from "./salesApi.js";
import { loadState } from "./store.js";
import { canWriteBySubscription, hasPermission, subscriptionBlockedMessage } from "./utils.js";

function companyIdFromState() {
  return loadState().settings.companyId;
}

function currentLocalUser() {
  const state = loadState();
  return state.users.find((user) => user.id === state.session);
}

async function requireSupabaseSession() {
  const {
    data: { session },
    error,
  } = await supabase.auth.getSession();

  if (error || !session?.user) {
    return { ok: false, message: "Sua sessão expirou. Saia e entre novamente antes de mexer no caixa." };
  }

  return { ok: true, user: session.user };
}

export async function registerCashExpenseInSupabase({ description, amount, payment }) {
  if (!supabase) return { ok: false, message: "Supabase não configurado." };
  if (!hasPermission(currentLocalUser(), "manageCash")) return { ok: false, message: "Seu cargo não permite mexer no caixa." };
  if (!canWriteBySubscription(loadState())) return { ok: false, message: subscriptionBlockedMessage(loadState()) };

  const session = await requireSupabaseSession();
  if (!session.ok) return session;

  const companyId = companyIdFromState();
  if (!companyId) return { ok: false, message: "Empresa não encontrada." };

  const { error } = await supabase.from("cash_movements").insert({
    company_id: companyId,
    user_id: session.user.id,
    type: "saida",
    description,
    amount: Number(amount || 0),
    payment,
  });

  if (error) return { ok: false, message: error.message || "Não foi possível registrar a despesa." };

  await syncFinanceFromSupabase({ force: true });
  return { ok: true };
}

export async function registerCashClosingInSupabase({ openingAmount, expectedAmount, countedAmount, responsible, notes }) {
  if (!supabase) return { ok: false, message: "Supabase não configurado." };
  if (!hasPermission(currentLocalUser(), "manageCash")) return { ok: false, message: "Seu cargo não permite fechar caixa." };
  if (!canWriteBySubscription(loadState())) return { ok: false, message: subscriptionBlockedMessage(loadState()) };

  const session = await requireSupabaseSession();
  if (!session.ok) return session;

  const companyId = companyIdFromState();
  if (!companyId) return { ok: false, message: "Empresa não encontrada." };

  const { error } = await supabase.from("cash_closings").insert({
    company_id: companyId,
    user_id: session.user.id,
    opening_amount: Number(openingAmount || 0),
    expected_amount: Number(expectedAmount || 0),
    counted_amount: Number(countedAmount || 0),
    difference: Number(countedAmount || 0) - Number(expectedAmount || 0),
    responsible,
    notes,
  });

  if (error) return { ok: false, message: error.message || "Não foi possível registrar o fechamento." };

  await syncFinanceFromSupabase({ force: true });
  return { ok: true };
}

export async function receiveAccountInSupabase({ receivableId, payment }) {
  if (!supabase) return { ok: false, message: "Supabase não configurado." };
  if (!hasPermission(currentLocalUser(), "manageCash")) return { ok: false, message: "Seu cargo não permite receber contas fiado." };
  if (!canWriteBySubscription(loadState())) return { ok: false, message: subscriptionBlockedMessage(loadState()) };

  const session = await requireSupabaseSession();
  if (!session.ok) return session;

  const { data, error } = await supabase
    .rpc("receive_account_receivable", {
      p_receivable_id: receivableId,
      p_payment: payment,
    })
    .single();

  if (error) return { ok: false, message: error.message || "Não foi possível receber esta conta." };

  await Promise.all([syncFinanceFromSupabase({ force: true }), syncSalesFromSupabase({ force: true })]);
  return { ok: true, cashMovementId: data.cash_movement_id, amount: Number(data.received_amount || 0) };
}
