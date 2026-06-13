import { isSupabaseConfigured, login, register, requestPasswordReset, updatePassword } from "../auth.js";
import { navigate } from "../router.js";
import { runtimeConfig } from "../runtimeConfig.js";
import { formData, formatCnpj, formatCpf, onlyDigits, planRules, toast } from "../utils.js";

const planAliases = {
  essencial: "starter",
  starter: "starter",
  basico: "starter",
  básico: "starter",
  profissional: "professional",
  professional: "professional",
  premium: "premium",
};
const PENDING_CHECKOUT_SESSION_KEY = "estoq_pending_checkout_session";

function plansUrl() {
  return runtimeConfig.landingUrl ? `${runtimeConfig.landingUrl}/#planos` : "/#/register";
}

function redirectToPlans() {
  window.location.href = plansUrl();
}

function selectedPlanFromUrl() {
  const query = window.location.hash.split("?")[1] || "";
  const plan = new URLSearchParams(query).get("plan") || "";
  return planAliases[plan.toLowerCase()] || "";
}

function passwordValidationMessage(password) {
  if (String(password || "").length < 8) return "A senha precisa ter no mínimo 8 caracteres.";
  if (!/[A-Za-z]/.test(password)) return "A senha precisa ter pelo menos uma letra.";
  if (!/\d/.test(password)) return "A senha precisa ter pelo menos um número.";
  if (!/[^A-Za-z0-9]/.test(password)) return "A senha precisa ter pelo menos um símbolo.";
  return "";
}

function authCard(mode) {
  const isLogin = mode === "/login";
  const isReset = mode === "/reset-password";
  const selectedPlan = selectedPlanFromUrl();
  const selectedPlanNotice = selectedPlan
    ? `
      <div class="auth-alert success">
        Plano escolhido: <strong>${planRules[selectedPlan].label}</strong>. Depois de entrar, abriremos a assinatura com 15 dias grátis.
      </div>
    `
    : !isLogin && !isReset
      ? `
        <div class="auth-alert">
          Se você é proprietário, escolha um plano antes de criar a conta. Funcionários convidados podem continuar com o e-mail cadastrado pelo dono.
        </div>
      `
    : "";
  return `
    <section class="auth-page">
      <div class="auth-visual">
        <div class="auth-glow auth-glow-one"></div>
        <div class="auth-glow auth-glow-two"></div>
        <div class="auth-visual-content">
          <div class="brand large brand-lockup auth-brand">
            <img class="brand-logo brand-wordmark" src="./assets/img/estoq-logo-ai.png" alt="ESTOQ - Estoque simples. Gestão inteligente." />
          </div>
          <div class="auth-copy">
            <span class="auth-kicker">Estoque simples. Gestão inteligente.</span>
            <h2>Controle seu estoque sem complicação</h2>
            <p>Gestão simples, rápida e moderna para pequenos negócios.</p>
          </div>
          <div class="auth-features">
            <span>Controle de estoque</span>
            <span>Scanner QR Code</span>
            <span>Fluxo de caixa</span>
            <span>Gestão de vendas</span>
          </div>
        </div>
        <div class="dashboard-preview">
          <div class="preview-window-bar">
            <span></span><span></span><span></span>
          </div>
          <div class="preview-shell">
            <aside>
              <b></b>
              <span></span><span></span><span></span><span></span>
            </aside>
            <main>
              <div class="preview-head">
                <strong>Dashboard</strong>
                <small>Hoje</small>
              </div>
              <div class="preview-cards">
                <article><small>Vendas</small><strong>R$ 2.458</strong><span></span></article>
                <article><small>Produtos</small><strong>342</strong><span></span></article>
                <article><small>Estoque baixo</small><strong>8</strong><span></span></article>
              </div>
              <div class="preview-chart">
                <i style="height: 38%"></i><i style="height: 58%"></i><i style="height: 46%"></i><i style="height: 74%"></i><i style="height: 62%"></i><i style="height: 86%"></i>
              </div>
              <div class="preview-table">
                <span></span><span></span><span></span>
              </div>
            </main>
          </div>
        </div>
      </div>
      <div class="auth-panel">
      <div class="auth-card">
        <div class="auth-mobile-logo">
          <img class="brand-logo brand-wordmark" src="./assets/img/estoq-logo-ai.png" alt="ESTOQ" />
        </div>
        <span class="eyebrow">${isReset ? "Nova senha" : isLogin ? "Acesso seguro" : "Comece hoje"}</span>
        <h1>${isReset ? "Criar nova senha" : isLogin ? "Entrar no ESTOQ" : "Criar conta grátis"}</h1>
        <p class="muted">
          ${
            isReset
              ? "Digite uma senha forte para voltar a acessar sua conta com segurança."
              : isLogin
                ? "Acesse seu painel para vender, controlar estoque e acompanhar o caixa."
                : "Proprietário informa a empresa. Funcionário usa o e-mail cadastrado pelo dono e deixa Empresa em branco."
          }
        </p>
        ${
          isSupabaseConfigured
            ? ""
            : `
              <div class="auth-alert">
                Informe a URL e a chave pública do Supabase em app/assets/js/supabaseConfig.js.
              </div>
            `
        }
        ${selectedPlanNotice}
        <form id="auth-form" class="form-stack">
          ${
            isReset || isLogin
              ? ""
              : `
                <label>Nome
                  <input name="name" required placeholder="Seu nome" />
                </label>
                <label>Empresa
                  <input name="company" placeholder="Dono: nome da loja. Funcionário: deixe em branco." />
                </label>
                <div class="auth-document-grid">
                  <label>Documento
                    <select name="companyDocumentType">
                      <option value="cnpj">CNPJ</option>
                      <option value="cpf">CPF</option>
                    </select>
                  </label>
                  <label>CPF/CNPJ
                    <input name="companyDocument" inputmode="numeric" placeholder="00.000.000/0000-00" />
                  </label>
                </div>
              `
          }
          ${
            isReset
              ? ""
              : `
                <label class="auth-input">E-mail
                  <span>@</span>
                  <input name="email" type="email" required placeholder="você@loja.com" />
                </label>
              `
          }
          <label class="auth-input">Senha
            <span>*</span>
            <input name="password" type="password" required minlength="8" placeholder="Mínimo 8 caracteres, letra, número e símbolo" />
          </label>
          ${
            isReset
              ? `
                <label class="auth-input">Confirmar senha
                  <span>*</span>
                  <input name="confirmPassword" type="password" required minlength="8" placeholder="Digite a senha novamente" />
                </label>
              `
              : ""
          }
          ${isLogin ? '<button class="auth-forgot" type="button">Esqueci minha senha</button>' : ""}
          <button class="button primary wide auth-submit" type="submit">${isReset ? "Salvar nova senha" : isLogin ? "Entrar" : "Criar conta"}</button>
        </form>
        ${
          isReset
            ? '<button class="text-button" data-auth-login>Voltar para o login</button>'
            : `
              <button class="text-button" data-auth-switch>
                ${isLogin ? "Criar conta" : "Já tenho conta"}
              </button>
            `
        }
      </div>
      </div>
    </section>
  `;
}

export function renderAuth(path) {
  queueMicrotask(() => {
    const form = document.getElementById("auth-form");
    const switcher = document.querySelector("[data-auth-switch]");
    const forgot = document.querySelector(".auth-forgot");
    const loginBack = document.querySelector("[data-auth-login]");
    const companyInput = form?.querySelector('input[name="company"]');
    const documentType = form?.querySelector('select[name="companyDocumentType"]');
    const documentInput = form?.querySelector('input[name="companyDocument"]');

    const syncCompanyDocument = () => {
      if (!documentInput || !documentType) return;
      const hasCompany = Boolean(companyInput?.value?.trim());
      documentInput.disabled = !hasCompany;
      documentInput.placeholder = documentType.value === "cpf" ? "000.000.000-00" : "00.000.000/0000-00";
      if (!hasCompany) documentInput.value = "";
    };

    companyInput?.addEventListener("input", syncCompanyDocument);
    documentType?.addEventListener("change", () => {
      if (documentInput) documentInput.value = documentType.value === "cpf" ? formatCpf(documentInput.value) : formatCnpj(documentInput.value);
      syncCompanyDocument();
    });
    documentInput?.addEventListener("input", () => {
      documentInput.value = documentType?.value === "cpf" ? formatCpf(documentInput.value) : formatCnpj(documentInput.value);
    });
    syncCompanyDocument();

    form?.addEventListener("submit", async (event) => {
      event.preventDefault();
      const data = formData(form);
      const submitter = form.querySelector('button[type="submit"]');

      if (path === "/reset-password") {
        const passwordMessage = passwordValidationMessage(data.password);
        if (passwordMessage) {
          toast(passwordMessage, "danger");
          return;
        }
        if (data.password !== data.confirmPassword) {
          toast("As senhas precisam ser iguais.", "danger");
          return;
        }

        submitter.disabled = true;
        submitter.textContent = "Salvando...";
        const result = await updatePassword(data.password);
        if (!result.ok) {
          toast(result.message, "danger");
          submitter.disabled = false;
          submitter.textContent = "Salvar nova senha";
          return;
        }

        toast(result.message, "success");
        navigate("/dashboard");
        return;
      }

      if (path === "/login") {
        submitter.disabled = true;
        submitter.textContent = "Entrando...";
        const result = await login(data.email, data.password);
        if (!result.ok) {
          toast(result.message, "danger");
          submitter.disabled = false;
          submitter.textContent = "Entrar";
          return;
        }
      } else {
        const passwordMessage = passwordValidationMessage(data.password);
        if (passwordMessage) {
          toast(passwordMessage, "danger");
          return;
        }
        const company = data.company?.trim();
        const companyDocumentDigits = onlyDigits(data.companyDocument);
        const documentSize = data.companyDocumentType === "cpf" ? 11 : 14;
        if (company && companyDocumentDigits && companyDocumentDigits.length !== documentSize) {
          toast(`Informe um ${data.companyDocumentType?.toUpperCase()} valido ou deixe o documento em branco.`, "danger");
          return;
        }
        const selectedPlan = selectedPlanFromUrl();
        if (company && !selectedPlan) {
          toast("Escolha um plano antes de criar a conta da empresa.", "warning");
          setTimeout(redirectToPlans, 900);
          return;
        }

        submitter.disabled = true;
        submitter.textContent = "Criando...";
        const result = await register({ ...data, plan: selectedPlan });
        if (!result.ok) {
          toast(result.message, "danger");
          submitter.disabled = false;
          submitter.textContent = "Criar conta";
          return;
        }
        if (result.needsConfirmation) {
          toast(result.message, "success");
          navigate(selectedPlan ? `/login?plan=${selectedPlan}` : "/login");
          return;
        }
      }

      const selectedPlan = selectedPlanFromUrl();
      const pendingCheckoutSession = localStorage.getItem(PENDING_CHECKOUT_SESSION_KEY);
      if (pendingCheckoutSession) {
        localStorage.removeItem(PENDING_CHECKOUT_SESSION_KEY);
        navigate(`/sucesso?session_id=${pendingCheckoutSession}`);
        return;
      }

      navigate(selectedPlan ? `/subscription?checkout=${selectedPlan}` : "/dashboard");
    });

    switcher?.addEventListener("click", () => {
      const selectedPlan = selectedPlanFromUrl();
      if (path === "/login" && !selectedPlan) {
        redirectToPlans();
        return;
      }
      const target = path === "/login" ? "/register" : "/login";
      navigate(selectedPlan ? `${target}?plan=${selectedPlan}` : target);
    });
    loginBack?.addEventListener("click", () => navigate("/login"));
    forgot?.addEventListener("click", async () => {
      const email = form?.querySelector('input[name="email"]')?.value?.trim();
      if (!email) {
        toast("Informe seu e-mail para recuperar a senha.", "warning");
        form?.querySelector('input[name="email"]')?.focus();
        return;
      }

      forgot.disabled = true;
      forgot.textContent = "Enviando...";
      const result = await requestPasswordReset(email);
      toast(result.message, result.ok ? "success" : "danger");
      forgot.disabled = false;
      forgot.textContent = "Esqueci minha senha";
    });
  });

  return authCard(path);
}
