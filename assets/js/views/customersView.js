import { saveCustomerToSupabase, syncCustomersFromSupabase } from "../customersApi.js";
import { loadState } from "../store.js";
import { byDateDesc, displayMoney, formData, formatCep, formatCnpj, formatCpf, formatPhone, hasPermission, hasPlanFeature, normalize, shortDate, toast } from "../utils.js";

let customerQuery = "";
let syncWarningShown = false;

function documentLabel(customer) {
  if (customer.documentType === "cpf") return `CPF ${customer.document || ""}`;
  if (customer.documentType === "cnpj") return `CNPJ ${customer.document || ""}`;
  return "Não informado";
}

function wireCustomers() {
  const form = document.getElementById("customer-form");
  const search = document.getElementById("customer-search");
  const docType = form?.querySelector('[name="documentType"]');
  const docInput = form?.querySelector('[name="document"]');
  const phoneInput = form?.querySelector('[name="phone"]');
  const zipInput = form?.querySelector('[name="zipCode"]');
  const streetInput = form?.querySelector('[name="street"]');
  const districtInput = form?.querySelector('[name="district"]');
  const cityInput = form?.querySelector('[name="city"]');

  const syncDocument = () => {
    const disabled = docType?.value === "nao_informado";
    if (docInput) {
      docInput.disabled = disabled;
      docInput.placeholder = disabled ? "Não informado" : docType?.value === "cnpj" ? "00.000.000/0000-00" : "000.000.000-00";
      if (disabled) docInput.value = "";
    }
  };
  docType?.addEventListener("change", syncDocument);
  syncDocument();

  phoneInput?.addEventListener("input", () => {
    phoneInput.value = formatPhone(phoneInput.value);
  });

  docInput?.addEventListener("input", () => {
    if (docType?.value === "cpf") docInput.value = formatCpf(docInput.value);
    if (docType?.value === "cnpj") docInput.value = formatCnpj(docInput.value);
  });

  zipInput?.addEventListener("input", () => {
    zipInput.value = formatCep(zipInput.value);
  });

  zipInput?.addEventListener("blur", async () => {
    const digits = zipInput.value.replace(/\D/g, "");
    if (digits.length !== 8 || !streetInput) return;
    try {
      const response = await fetch(`https://viacep.com.br/ws/${digits}/json/`);
      const address = await response.json();
      if (address?.erro) return;
      streetInput.value = address.logradouro || streetInput.value;
      if (districtInput) districtInput.value = address.bairro || districtInput.value;
      if (cityInput) cityInput.value = [address.localidade, address.uf].filter(Boolean).join(" - ");
      toast("Endereço preenchido pelo CEP.");
    } catch {
      toast("Não foi possível buscar o CEP agora.", "warning");
    }
  });

  syncCustomersFromSupabase().then((result) => {
    if (!result.ok && !syncWarningShown) {
      syncWarningShown = true;
      toast(`Clientes ainda não sincronizaram: ${result.message}`, "warning");
    }
  });

  form?.addEventListener("submit", async (event) => {
    event.preventDefault();
    const submitButton = form.querySelector('button[type="submit"]');
    const originalSubmitText = submitButton?.textContent || "";
    const data = formData(form);
    const payload = {
      name: data.name?.trim(),
      phone: data.phone?.trim(),
      email: data.email?.trim(),
      documentType: data.documentType || "nao_informado",
      document: data.documentType === "nao_informado" ? "" : data.document?.trim(),
      city: data.city?.trim(),
      street: data.street?.trim(),
      number: data.number?.trim(),
      district: data.district?.trim(),
      complement: data.complement?.trim(),
      zipCode: data.zipCode?.trim(),
      notes: data.notes?.trim(),
    };

    if (!payload.name) {
      toast("Informe o nome do cliente.", "danger");
      return;
    }

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Salvando...";
    }

    const result = await saveCustomerToSupabase(payload);
    if (submitButton) {
      submitButton.disabled = false;
      submitButton.textContent = originalSubmitText;
    }

    if (!result.ok) {
      toast(result.message, "danger");
      return;
    }

    await syncCustomersFromSupabase({ force: true });
    toast("Cliente cadastrado.");
    form.reset();
    syncDocument();
  });

  search?.addEventListener("input", (event) => {
    customerQuery = event.target.value;
    window.dispatchEvent(new CustomEvent("state:changed"));
  });
}

export function renderCustomers() {
  const state = loadState();
  const customers = state.customers.filter((customer) =>
    normalize(`${customer.name} ${customer.phone} ${customer.email} ${customer.document} ${customer.documentType} ${customer.city} ${customer.address} ${customer.street} ${customer.number} ${customer.district} ${customer.complement} ${customer.zipCode}`).includes(
      normalize(customerQuery)
    )
  );
  const showReceivables = hasPlanFeature(state, "receivables");
  const user = state.users.find((item) => item.id === state.session);
  const hideFinancialValues = !hasPermission(user, "viewFinancialValues");
  queueMicrotask(wireCustomers);

  return `
    <div class="split-layout">
      <form id="customer-form" class="panel form-panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Relacionamento</span>
            <h2>Novo cliente</h2>
          </div>
        </div>
        <div class="form-grid">
          <label class="span-2">Nome
            <input name="name" required placeholder="Cliente ou empresa" />
          </label>
          <label>Telefone
            <input name="phone" placeholder="(00) 00000-0000" />
          </label>
          <label>E-mail
            <input name="email" type="email" placeholder="cliente@email.com" />
          </label>
          <label>Documento
            <select name="documentType">
              <option value="cpf">CPF</option>
              <option value="cnpj">CNPJ</option>
              <option value="nao_informado">Não informado</option>
            </select>
          </label>
          <label>CPF/CNPJ
            <input name="document" placeholder="000.000.000-00" />
          </label>
          <label>CEP
            <input name="zipCode" inputmode="numeric" placeholder="00000-000" />
          </label>
          <label>Cidade
            <input name="city" placeholder="Cidade" />
          </label>
          <label>Rua
            <input name="street" placeholder="Rua / avenida" />
          </label>
          <label>Número
            <input name="number" placeholder="Número" />
          </label>
          <label>Bairro
            <input name="district" placeholder="Bairro" />
          </label>
          <label>Complemento
            <input name="complement" placeholder="Apto, sala, referência" />
          </label>
          <label class="span-2">Observações
            <textarea name="notes" rows="3" placeholder="Preferências, histórico, combinados..."></textarea>
          </label>
        </div>
        <button class="button primary wide" type="submit">Salvar cliente</button>
      </form>

      <section class="panel">
        <div class="section-head">
          <div>
            <span class="eyebrow">Clientes</span>
            <h2>Consulta de clientes</h2>
          </div>
        </div>
        <input class="search-input table-search" id="customer-search" placeholder="Buscar por nome, CPF ou CNPJ" value="${customerQuery}" />
        <div class="table-wrap">
          <table>
            <thead><tr><th>Nome</th><th>Documento</th><th>Contato</th><th>Endereço</th><th>Compras</th><th>Total</th>${showReceivables ? "<th>A receber</th>" : ""}</tr></thead>
            <tbody>
              ${customers
                .map((customer) => {
                  const purchases = state.sales.filter((sale) => sale.customerId === customer.id).sort(byDateDesc);
                  const total = purchases.reduce((sum, sale) => sum + sale.total, 0);
                  const pending = (state.accountsReceivable || [])
                    .filter((item) => item.customerId === customer.id && item.status === "open")
                    .reduce((sum, item) => sum + Number(item.amount), 0);
                  return `
                    <tr>
                      <td><strong>${customer.name}</strong><br><small>${customer.notes || "Sem observações"}</small></td>
                      <td>${documentLabel(customer)}</td>
                      <td>${customer.phone || "Sem telefone"}<br><small>${customer.email || "Sem e-mail"}</small></td>
                      <td>${customer.city || "Não informada"}<br><small>${[customer.street || customer.address, customer.number, customer.district].filter(Boolean).join(", ") || customer.zipCode || ""}</small></td>
                      <td>${purchases.length}${purchases[0] ? `<br><small>Última: ${shortDate(purchases[0].date)}</small>` : ""}</td>
                      <td>${displayMoney(total, hideFinancialValues)}</td>
                      ${showReceivables ? `<td><span class="badge ${pending > 0 ? "warning" : "success"}">${displayMoney(pending, hideFinancialValues)}</span></td>` : ""}
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  `;
}
