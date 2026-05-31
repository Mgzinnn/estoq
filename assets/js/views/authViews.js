import { isSupabaseConfigured, login, register, requestPasswordReset, updatePassword } from "../auth.js";
import { navigate } from "../router.js";
import { formData, toast } from "../utils.js";

function passwordValidationMessage(password) {
  if (String(password || "").length < 8) return "A senha precisa ter no mínimo 8 caracteres.";
  if (!/[A-Za-z]/.test(password)) return "A senha precisa ter pelo menos uma letra.";
  if (!/\d/.test(password)) return "A senha precisa ter pelo menos um número.";
  if (!/[^A-Za-z0-9]/.test(password)) return "A senha precisa ter pelo menos um simbolo.";
  return "";
}

function authCard(mode) {
  const isLogin = mode === "/login";
  const isReset = mode === "/reset-password";
  return `
    <section class="auth-page">
      <div class="auth-visual">
        <div class="auth-glow auth-glow-one"></div>
        <div class="auth-glow auth-glow-two"></div>
        <div class="auth-visual-content">
          <div class="brand large brand-lockup auth-brand">
            <img class="brand-logo brand-wordmark" src="./assets/img/estoq-logo-ai.png" alt="ESTOQ - Estoque simples. Gestáo inteligente." />
          </div>
          <div class="auth-copy">
            <span class="auth-kicker">Estoque simples. Gestáo inteligente.</span>
            <h2>Controle seu estoque sem complicação</h2>
            <p>Gestáo simples, rápida e moderna para pequenos negocios.</p>
          </div>
          <div class="auth-features">
            <span>Controle de estoque</span>
            <span>Scanner QR Code</span>
            <span>Fluxo de caixa</span>
            <span>Gestáo de vendas</span>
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
        <h1>${isReset ? "Criar nova senha" : isLogin ? "Entrar no ESTOQ" : "Criar conta gratis"}</h1>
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
                Informe a URL e a chave pública do Supabase em assets/js/supabaseConfig.js.
              </div>
            `
        }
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
            <input name="password" type="password" required minlength="8" placeholder="Mínimo 8 caracteres, letra, número e simbolo" />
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
                ${isLogin ? "Ainda não tenho conta" : "J? tenho conta"}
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
        submitter.disabled = true;
        submitter.textContent = "Criando...";
        const result = await register(data);
        if (!result.ok) {
          toast(result.message, "danger");
          submitter.disabled = false;
          submitter.textContent = "Criar conta";
          return;
        }
        if (result.needsConfirmation) {
          toast(result.message, "success");
          navigate("/login");
          return;
        }
      }

      navigate("/dashboard");
    });

    switcher?.addEventListener("click", () => navigate(path === "/login" ? "/register" : "/login"));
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
