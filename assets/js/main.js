import { renderApp } from "./router.js";
import { listenToAuthChanges } from "./auth.js";
import { applyTheme } from "./utils.js";

applyTheme();
listenToAuthChanges();

document.addEventListener("keydown", (event) => {
  if (event.key !== "Escape") return;
  const modal = document.querySelector(".payment-modal, .scanner-modal");
  if (!modal) return;
  window.dispatchEvent(new CustomEvent("estoq:close-modal"));
  modal.remove();
});

renderApp().catch((error) => {
  console.error("Erro ao iniciar o ESTOQ.", error);
  const app = document.getElementById("app");
  if (app) {
    app.innerHTML = `
      <section class="boot-fallback">
        <div class="boot-card">
          <h1>Erro ao iniciar</h1>
          <p>Atualize a página com Ctrl + F5. Se continuar, confira se o servidor local está aberto em http://localhost:5501.</p>
          <small>${error?.message || "Erro desconhecido"}</small>
        </div>
      </section>
    `;
  }
});
