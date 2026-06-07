import { supabase } from "./auth.js";
import { loadState, updateState } from "./store.js";
import { canWriteBySubscription, hasPermission, isPlanLimitReached, planLimitText, subscriptionBlockedMessage } from "./utils.js";

let loadedTeamCompanyId = "";
let teamLoadingPromise = null;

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
    return { ok: false, message: "Sua sessão expirou. Saia e entre novamente." };
  }

  return { ok: true, user: session.user };
}

function toAppUser(row) {
  return {
    id: row.id,
    supabaseId: row.user_id || "",
    name: row.name,
    email: row.email,
    companyId: row.company_id,
    company: loadState().settings.companyName,
    role: row.role,
    commissionRate: Number(row.commission_rate || 0),
    active: row.active !== false,
    pending: !row.user_id,
  };
}

function friendlyTeamError(error, fallback) {
  const message = error?.message || "";
  if (message.includes("Limite de usuários do plano atingido")) {
    return "Limite de usuários do plano atingido.";
  }
  return message || fallback;
}

export async function syncTeamFromSupabase({ force = false } = {}) {
  if (!supabase) return { ok: false, message: "Supabase não configurado." };

  const companyId = companyIdFromState();
  if (!companyId) return { ok: false, message: "Empresa não encontrada." };

  if (!force && loadedTeamCompanyId === companyId) return { ok: true };
  if (teamLoadingPromise) return teamLoadingPromise;

  teamLoadingPromise = (async () => {
    const session = await requireSupabaseSession();
    if (!session.ok) {
      teamLoadingPromise = null;
      return session;
    }

    const { data, error } = await supabase
      .from("company_users")
      .select("id, company_id, user_id, name, email, role, active, commission_rate, created_at")
      .eq("company_id", companyId)
      .order("created_at", { ascending: true });

    teamLoadingPromise = null;

    if (error) return { ok: false, message: error.message || "Não foi possível carregar funcionários." };

    updateState((state) => {
      const currentSession = state.session;
      const currentUser = state.users.find((user) => user.id === currentSession);
      state.users = (data || []).map(toAppUser);
      const syncedCurrent =
        state.users.find((user) => user.supabaseId && user.supabaseId === session.user.id) ||
        state.users.find((user) => user.email?.toLowerCase() === session.user.email?.toLowerCase()) ||
        currentUser;
      if (syncedCurrent) state.session = syncedCurrent.id;
    });

    loadedTeamCompanyId = companyId;
    return { ok: true };
  })();

  return teamLoadingPromise;
}

export async function addEmployeeInSupabase({ name, email, role, commissionRate = 0 }) {
  if (!supabase) return { ok: false, message: "Supabase não configurado." };
  if (!hasPermission(currentLocalUser(), "manageTeam")) return { ok: false, message: "Seu cargo não permite cadastrar funcionários." };
  if (!canWriteBySubscription(loadState())) return { ok: false, message: subscriptionBlockedMessage(loadState()) };

  const session = await requireSupabaseSession();
  if (!session.ok) return session;

  const companyId = companyIdFromState();
  if (!companyId) return { ok: false, message: "Empresa não encontrada." };

  if (isPlanLimitReached(loadState(), "maxUsers", loadState().users.length)) {
    return { ok: false, message: `Seu plano permite até ${planLimitText(loadState(), "maxUsers")} usuários.` };
  }

  const { error } = await supabase.rpc("add_company_employee", {
    p_company_id: companyId,
    p_name: name,
    p_email: email,
    p_role: role,
  });

  if (error) return { ok: false, message: friendlyTeamError(error, "Não foi possível cadastrar funcionário.") };

  const { error: commissionError } = await supabase
    .from("company_users")
    .update({ commission_rate: Number(commissionRate || 0) })
    .eq("company_id", companyId)
    .eq("email", String(email || "").toLowerCase().trim());

  if (commissionError) return { ok: false, message: commissionError.message || "Funcionário criado, mas não foi possível salvar a comissão." };

  await syncTeamFromSupabase({ force: true });
  return { ok: true };
}

export async function updateEmployeeRoleInSupabase({ memberId, role, commissionRate = null }) {
  if (!supabase) return { ok: false, message: "Supabase não configurado." };
  if (!hasPermission(currentLocalUser(), "manageTeam")) return { ok: false, message: "Seu cargo não permite alterar permissões." };
  if (!canWriteBySubscription(loadState())) return { ok: false, message: subscriptionBlockedMessage(loadState()) };

  const session = await requireSupabaseSession();
  if (!session.ok) return session;

  const { error } = await supabase.rpc("update_company_employee_role", {
    p_member_id: memberId,
    p_role: role,
  });

  if (error) return { ok: false, message: error.message || "Não foi possível alterar permissão." };

  if (commissionRate !== null) {
    const { error: commissionError } = await supabase
      .from("company_users")
      .update({ commission_rate: Number(commissionRate || 0) })
      .eq("id", memberId);

    if (commissionError) return { ok: false, message: commissionError.message || "Não foi possível alterar comissão." };
  }

  await syncTeamFromSupabase({ force: true });
  return { ok: true };
}

export async function setEmployeeActiveInSupabase({ memberId, active }) {
  if (!supabase) return { ok: false, message: "Supabase não configurado." };
  if (!hasPermission(currentLocalUser(), "manageTeam")) return { ok: false, message: "Seu cargo não permite bloquear funcionários." };
  if (!canWriteBySubscription(loadState())) return { ok: false, message: subscriptionBlockedMessage(loadState()) };

  const session = await requireSupabaseSession();
  if (!session.ok) return session;

  const { error } = await supabase.rpc("set_company_employee_active", {
    p_member_id: memberId,
    p_active: active,
  });

  if (error) return { ok: false, message: error.message || "Não foi possível atualizar funcionário." };

  await syncTeamFromSupabase({ force: true });
  return { ok: true };
}

export async function removeEmployeeInSupabase({ memberId }) {
  if (!supabase) return { ok: false, message: "Supabase não configurado." };
  if (!hasPermission(currentLocalUser(), "manageTeam")) return { ok: false, message: "Seu cargo não permite excluir funcionários." };
  if (!canWriteBySubscription(loadState())) return { ok: false, message: subscriptionBlockedMessage(loadState()) };

  const session = await requireSupabaseSession();
  if (!session.ok) return session;

  const { error } = await supabase.rpc("remove_company_employee", {
    p_member_id: memberId,
  });

  if (error) return { ok: false, message: error.message || "Não foi possível excluir funcionário." };

  await syncTeamFromSupabase({ force: true });
  return { ok: true };
}
