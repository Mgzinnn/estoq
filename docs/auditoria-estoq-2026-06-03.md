# Auditoria completa do ESTOQ

Data: 03/06/2026  
Objetivo: avaliar o ESTOQ antes de vender para clientes reais pagantes.

## Resumo executivo

O ESTOQ tem uma base muito boa para um SaaS de controle de estoque simples: possui autenticação, multiempresa, produtos, vendas, estoque, caixa, clientes, fornecedores, planos, Stripe, Supabase, Vercel, PWA, scanner e regras de permissões. A direção do produto está correta para pequenos comércios.

Mesmo assim, eu **não recomendo lançamento aberto para muitos clientes ainda**. O sistema está perto de um beta comercial, mas antes de vender de forma ampla precisa corrigir alguns pontos que podem causar perda de venda, confusão no cadastro, falha mobile, problema de cobrança ou risco de segurança.

Minha recomendação prática:

- Pode avançar para **beta controlado com poucos clientes reais**, depois das correções de prioridade 1.
- Ainda não está pronto para tráfego aberto com anúncios, muitos cadastros e cobrança em escala.
- O foco agora deve ser: fluxo de compra/login, mobile, Stripe live, segurança multiempresa, cache/deploy, scanner e consistência visual.

## O que foi verificado

Foram analisados:

- Estrutura local do projeto.
- Arquivos principais do SaaS.
- Landing page dentro do projeto.
- Configuração Vercel local.
- Supabase: tabelas, RLS, policies, funções, índices, migrations e dados.
- Edge Functions do Supabase usadas para Stripe.
- Integração Stripe no código.
- Headers de produção na Vercel.
- Scanner QR Code/código de barras.
- Fluxos de produtos, estoque, venda, caixa, clientes, fornecedores, planos e permissões.
- Testes locais disponíveis.

## O que não foi possível verificar diretamente

Algumas partes dependem de painel externo ou aparelho real:

- Valores reais das variáveis secretas da Vercel e Supabase, porque chaves secretas não são expostas.
- Configuração visual completa do painel Stripe em modo live.
- Leitura real de câmera em Android, iPhone e PWA instalado.
- Webhook Stripe live recebendo evento real no momento da auditoria.
- Logs completos de produção em tempo real de todos os usuários.

Esses pontos precisam de teste manual final antes do lançamento.

---

# 1. Auditoria geral do SaaS

## Pontos fortes

- Produto tem foco claro: estoque, vendas, caixa e pequenos negócios.
- Estrutura multiempresa já existe.
- Supabase está sendo usado como fonte central do negócio.
- Stripe Checkout e Customer Portal estão implementados.
- Existem Edge Functions separadas para checkout, portal, webhook e sincronização.
- RLS está habilitado nas tabelas públicas.
- Há tabelas importantes para auditoria, cobrança, estoque, vendas e movimentações.
- O SaaS tem identidade visual própria, nome forte e proposta simples.
- O trial premium de 15 dias é uma boa estratégia de conversão.
- O sistema já possui páginas legais básicas: termos, privacidade, reembolso e contato.
- A navegação mobile melhorou e já tem menu inferior.
- O sistema tem potencial comercial real para pequenos comércios.

## Problemas críticos

### 1. Landing page aponta para domínio antigo

Foi identificado que a landing page contém links apontando para:

`https://estoq-smoky.vercel.app/#/register?plan=...`

Mas o projeto SaaS atual na Vercel aparece em outro domínio de produção, como:

`https://estoq-oxkw.vercel.app`

Risco:

- Cliente clica para assinar e entra em versão antiga.
- Cliente vê tela antiga de servidor local.
- Cliente cria conta no ambiente errado.
- Stripe pode redirecionar para URL incorreta.
- Você perde venda por confusão.

Correção obrigatória:

- Definir um domínio oficial único.
- Atualizar a landing para apontar sempre para o domínio oficial do SaaS.
- Usar uma variável/configuração central para URLs.

### 2. Textos com acentuação quebrada no código

Foram encontrados vários textos com caracteres quebrados no projeto, por exemplo:

- `GestÃ£o`
- `cÃ¢mera`
- `PermissÃ£o`
- `NÃ£o`
- `negÃ³cio`
- `UsuÃ¡rios`

Risco:

- O cliente vê textos feios ou incorretos.
- A percepção de produto profissional cai.
- Pode afetar e-mails, scanner, mensagens de erro, funções e manifest PWA.

Correção obrigatória:

- Padronizar todos os arquivos como UTF-8.
- Revisar visualmente todas as telas.
- Corrigir textos no frontend, Edge Functions, manifest e mensagens de erro.

### 3. Uso intenso de `innerHTML`

O frontend usa muitos blocos de HTML montados por string. Isso é comum em apps simples, mas exige escape de dados.

Risco:

- Nome de produto, cliente, fornecedor ou empresa malicioso pode injetar HTML.
- Pode gerar XSS, telas falsas, links falsos ou alteração visual indevida.
- Em SaaS com dados de clientes, isso é risco alto.

Correção obrigatória:

- Criar função central de escape de HTML.
- Aplicar escape em todo dado vindo do banco.
- Preferir `textContent` quando possível.
- Auditar todos os templates que renderizam dados digitados pelo usuário.

### 4. Controle de versão local está frágil

O estado local mostrou muitos arquivos como não rastreados pelo Git.

Risco:

- Você pode perder código.
- A Vercel pode estar publicando versão diferente da pasta local.
- Fica difícil saber o que está em produção.
- Atualizações futuras podem quebrar sem histórico confiável.

Correção obrigatória:

- Garantir que todos os arquivos reais estejam versionados.
- Fazer commit limpo.
- Publicar a partir de um repositório único.
- Conferir se Vercel usa o mesmo GitHub e branch.

### 5. Scanner ainda precisa de validação real

O código do scanner já tem estrutura boa com `html5-qrcode`, fallback manual, tratamento de permissão, câmera traseira e limpeza ao fechar. Porém o usuário relatou que no celular ainda não funciona de forma confiável.

Risco:

- Scanner é uma promessa forte do produto.
- Se não funcionar, o cliente perde confiança.
- Em mercado/loja, leitor ruim causa fricção no caixa.

Correção obrigatória:

- Testar em Android Chrome real.
- Testar como PWA instalado.
- Testar iPhone Safari.
- Testar com QR Code real e EAN-13 real.
- Garantir que o botão abre modal em todas as telas.
- Garantir mensagem clara quando câmera for bloqueada.

---

# 2. Auditoria de frontend

## Login

Pontos bons:

- Visual premium.
- Identidade ESTOQ forte.
- Campos claros.
- Fluxo com esqueci minha senha.

Problemas:

- Em mobile, telas anteriores mostraram cortes e necessidade de zoom.
- Logo grande pode ocupar espaço demais em celular pequeno.
- Placeholder de senha ficou cortado em alguns prints.
- Precisa garantir que não exista mais tela técnica de "Abrir servidor local" em produção.

Obrigatório:

- Testar em 360px, 390px, 414px e tablet.
- Reduzir tamanho do logo no mobile.
- Garantir `overflow-x: hidden` real.
- Verificar se o PWA abre direto no login.

## Cadastro

Pontos bons:

- Fluxo simples.
- Permite proprietário criar empresa.
- Funcionário pode entrar pelo e-mail reservado.

Problemas:

- Campo empresa ainda pode confundir: proprietário preenche, funcionário deixa em branco.
- Se o cliente vier da landing com plano escolhido, o cadastro precisa preservar esse plano.
- É preciso evitar empresa duplicada em múltiplos cliques ou recarregamento.

Obrigatório:

- Mostrar texto mais claro:
  "Se você é funcionário, use o e-mail cadastrado pelo proprietário e deixe empresa em branco."
- Desabilitar botão enquanto cria conta.
- Confirmar no banco se e-mail reservado entra na empresa correta.

## Landing page

Pontos bons:

- Tem planos.
- Tem preço.
- Tem proposta comercial.

Problemas críticos:

- Links apontam para domínio antigo.
- Preços da landing parecem estar com centavos, enquanto o SaaS mostra valores sem centavos.
- A landing e o SaaS precisam usar os mesmos nomes e benefícios.

Obrigatório:

- Padronizar URLs.
- Padronizar preços.
- Padronizar nomes: Essencial, Profissional, Premium.
- Garantir CTA para `/register?plan=starter`, `/register?plan=professional`, `/register?plan=premium`.

## Dashboard

Pontos bons:

- Métricas úteis para pequeno comércio.
- Valor oculto é importante.
- Visual tem boa direção.

Problemas:

- Em prints mobile, o hero ficou largo demais e cortou lateralmente.
- Botões grandes podem estourar em celulares menores.
- Cards precisam priorizar informação prática, não apenas estética.

Indicadores essenciais:

- Vendas de hoje.
- Saldo do dia.
- Produtos com estoque baixo.
- Produtos próximos do vencimento.
- Contas a receber.
- Últimas vendas.
- Últimas movimentações.

Melhorias:

- Hero menor no mobile.
- Cards mais compactos.
- Gráfico simples de vendas dos últimos 7 dias.
- Lista de alertas com prioridade.

## Produtos

Pontos bons:

- Cadastro, edição, busca, SKU, código de barras, preço, custo, margem, validade e fornecedor.
- Busca por barcode respeita empresa.

Problemas:

- Exclusão física de produto é perigosa.
- Produto vendido não deveria sumir do histórico.
- Validade no produto é limitada para mercados.

Obrigatório:

- Trocar exclusão real por "inativar produto".
- Manter histórico de vendas e estoque.
- Bloquear barcode duplicado por empresa.

Futuro:

- Controlar validade por lote, não só por produto.

## Estoque

Pontos bons:

- Entrada, saída, ajuste e histórico.
- Movimentação vinculada ao banco.
- Alertas de estoque baixo.

Problemas:

- Produto com múltiplas validades precisa de lote.
- Saída manual e venda precisam manter consistência transacional.
- Não pode permitir estoque negativo sem regra clara.

Obrigatório:

- Garantir que venda e baixa de estoque aconteçam em transação no banco.
- Bloquear estoque negativo ou exibir confirmação exclusiva para gerente/proprietário.
- Separar visualmente: estoque atual, alertas, histórico.

## Vendas

Pontos bons:

- Venda com carrinho.
- Forma de pagamento.
- Cliente e vendedor.
- Baixa automática de estoque.
- Registro de caixa.
- Cancelamento/estorno com permissão.

Problemas:

- Precisa validar melhor venda sem produto, quantidade zero, estoque insuficiente e pagamento fiado sem prazo.
- Cancelamento precisa gerar trilha de auditoria.
- Fiado precisa entrar em contas a receber.

Obrigatório:

- Confirmar que todo fechamento de venda usa RPC/transação.
- Registrar `sale_items`, `stock_movements`, `cash_movements` e `accounts_receivable` de forma atômica.
- Não deixar caixa editar venda sem permissão.

## Caixa

Pontos bons:

- Integra vendas.
- Tem entradas e saídas.
- Filtro por data.

Problemas:

- Relatórios de caixa podem ficar lentos se buscar muitos registros sem paginação.
- Fechamento de caixa precisa ser simples e auditável.
- Caixa não deve ver lucro, custo ou saldo sensível se não tiver permissão.

Obrigatório:

- Garantir que usuário caixa não receba dados financeiros sensíveis no frontend.
- Separar permissões de "registrar venda" e "ver financeiro".

## Clientes

Pontos bons:

- Cadastro com CPF/CNPJ, telefone, e-mail e endereço.
- Busca por nome/documento.

Problemas:

- CPF/CNPJ são dados pessoais.
- Precisa política de privacidade clara.
- Validação e formatação precisam ser consistentes.

Obrigatório:

- Máscara e validação de CPF/CNPJ/telefone.
- Não exibir dados sensíveis para perfis sem necessidade.

## Fornecedores

Pontos bons:

- Formulário completo.
- Histórico de compras.
- Endereço separado.

Problemas:

- Layout já melhorou, mas precisa evitar cartões muito espaçados no desktop.
- Compras recentes devem ser uma lista compacta.

Obrigatório:

- Manter formulário abaixo ou ao lado apenas quando houver espaço.
- Sem rolagem lateral global.

## Relatórios

Pontos bons:

- Existem métricas e snapshots.

Problemas:

- Algumas consultas do frontend usam limites fixos como 200, 300 ou 500 registros.
- Em empresa com muito movimento, relatório pode ficar incompleto.

Obrigatório:

- Relatórios devem ser gerados por intervalo de data no banco.
- Paginação para listas grandes.
- Considerar vendas canceladas, estornos, descontos e fiado.

---

# 3. Auditoria backend e lógica do sistema

## Cadastro e empresa

Situação atual:

- Existe lógica para criar empresa para proprietário.
- Existe lógica para funcionário reivindicar vínculo por e-mail.
- Existem RPCs para criação e vínculo.

Riscos:

- Cadastro incompleto pode deixar usuário sem empresa.
- Clique duplo pode tentar criar duplicidade.
- Funcionário com outro e-mail pode criar empresa própria, o que não é vazamento, mas pode confundir caso ele esteja tentando entrar na empresa do patrão.

Recomendação:

- Tela pós-login deve detectar:
  - usuário sem empresa;
  - usuário com empresa;
  - usuário funcionário pendente;
  - empresa criada parcialmente.
- Mostrar recuperação clara: "Não encontramos sua empresa. Fale com o proprietário ou crie sua loja."

## Produtos

Riscos:

- Produto hard delete.
- Barcode precisa ser único por empresa.
- Margem/preço precisam ser calculados com arredondamento previsível.

Recomendação:

- Usar `active=false` para remoção.
- Manter histórico de preço em futura versão.

## Estoque

Riscos:

- Estoque inconsistente se venda, estoque e caixa não forem transacionais.
- Ajuste manual sem motivo pode gerar auditoria fraca.

Recomendação:

- Todo ajuste deve registrar usuário, data, motivo e origem.
- Venda deve baixar estoque no banco, não apenas no frontend.

## Vendas

Riscos:

- Venda duplicada se o usuário clicar duas vezes.
- Venda fechada sem retorno claro se a internet oscilar.
- Cancelamento sem auditoria pode gerar fraude interna.

Recomendação:

- Botão de finalizar venda com estado "processando".
- Idempotência por chave local de venda.
- Senha/permissão para estorno e cancelamento.

## Caixa

Riscos:

- Entrada de venda e saída manual misturadas sem origem clara.
- Estorno precisa criar movimento inverso.

Recomendação:

- Campo `origin` ou `source_type`: sale, refund, expense, manual, receivable.
- Fechamento diário com resumo e diferença.

---

# 4. Auditoria Supabase/PostgreSQL

## Situação positiva

- Tabelas públicas principais estão com RLS habilitado.
- As tabelas principais possuem `company_id`.
- Existem políticas por membro/empresa.
- Existem índices em chaves estrangeiras importantes.
- Existem índices úteis para relatórios por empresa e data.
- As tabelas de produção estavam limpas de dados de teste no momento da auditoria.
- Existem tabelas importantes:
  - `companies`
  - `company_users`
  - `products`
  - `customers`
  - `suppliers`
  - `sales`
  - `sale_items`
  - `stock_movements`
  - `cash_movements`
  - `accounts_receivable`
  - `billing_events`
  - `product_batches`

## Problemas encontrados

### SECURITY DEFINER público

Existem várias funções públicas com `SECURITY DEFINER`, acessíveis a usuários autenticados.

Isso pode estar correto se cada função validar empresa, cargo e permissão internamente. Mas é um ponto sensível.

Risco:

- Usuário chamar RPC manualmente.
- Usuário tentar alterar `company_id`.
- Usuário tentar registrar venda em empresa de outro cliente.
- Usuário tentar manipular plano, caixa ou estoque.

Obrigatório:

- Revisar cada RPC com testes de ataque.
- Toda RPC deve validar:
  - `auth.uid()`;
  - vínculo ativo em `company_users`;
  - cargo permitido;
  - `company_id`;
  - status do plano;
  - origem dos registros.

### Índices duplicados/redundantes

Foram encontrados índices redundantes em produtos/barcode.

Risco:

- Não quebra o sistema.
- Mas aumenta manutenção e custo de escrita.

Recomendação:

- Manter apenas o índice único necessário para `(company_id, barcode)` quando barcode não for vazio.

### Coluna antiga `cancellation_password`

A tabela `companies` ainda possui coluna de senha/cancelamento antiga.

Risco:

- Se não for usada, gera confusão.
- Se algum código antigo usar, pode ser risco.

Recomendação:

- Remover em migration futura, se realmente não for usada.

### Validade por produto

Existe `expiration_date` em `products` e também `product_batches`.

Problema:

- Para mercado, um mesmo produto pode ter vários lotes com validades diferentes.
- Validade no produto funciona para MVP simples, mas não para operação real de perecíveis.

Recomendação:

- MVP: manter validade simples.
- Futuro: usar `product_batches` para lote, validade, quantidade e desconto.

## Nota do banco

Banco de dados: **7,7/10**

Boa base, mas exige revisão profunda das RPCs e testes multiempresa antes de escala.

---

# 5. Auditoria multiempresa

## O que está bom

- As tabelas principais possuem `company_id`.
- RLS está habilitado.
- Políticas usam vínculo com `company_users`.
- Usuários têm cargo por empresa.
- Stripe grava `company_id` em metadata.
- Webhook usa metadata/customer para atualizar empresa.

## Riscos

### Frontend não é barreira de segurança

Qualquer coisa no frontend pode ser alterada pelo usuário. Plano, cargo, empresa ativa e permissões não podem depender de localStorage.

Obrigatório:

- Banco/RPC precisa ser a verdade final.
- Nunca confiar em `company_id` vindo do frontend sem validar vínculo.

### Testes de ataque necessários

Antes de lançar, testar:

- Caixa tentando acessar caixa financeiro.
- Funcionário tentando acessar empresa de outro usuário.
- Usuário alterando `company_id` no navegador.
- Usuário chamando RPC manualmente.
- Usuário tentando criar produto acima do limite do plano.
- Usuário tentando alterar cargo de si mesmo.

## Nota multiempresa

Multiempresa: **7,2/10**

Estrutura boa, mas precisa de testes adversariais antes de venda em escala.

---

# 6. Auditoria planos e permissões

## Estratégia de trial

A estratégia de dar **15 dias de Premium completo** é boa.

Motivo:

- O cliente sente o valor máximo do produto.
- Ajuda a vender planos maiores.
- Reduz barreira inicial.

Risco:

- Se o usuário escolher plano menor, pode sentir perda após trial.

Recomendação:

- Durante o trial, mostrar:
  "Você está testando todos os recursos Premium. Após o teste, sua empresa continuará no plano escolhido."

## Planos

Sugestão de posicionamento:

### Essencial

Para pequenos comércios começando.

- Até 150 produtos.
- Até 2 usuários.
- 1 empresa.
- Vendas, estoque, clientes e caixa.
- Leitor de código.

### Profissional

Para lojas com mais movimento.

- Até 300 produtos.
- Até 5 usuários.
- 1 empresa.
- Fiado e contas a receber.
- Fornecedores.
- Relatórios.
- Vendedores/comissão.

### Premium

Para operação completa.

- Produtos ilimitados.
- Usuários ilimitados.
- Várias empresas.
- Auditoria avançada.
- Relatórios avançados.
- Prioridade em suporte.

## Problemas

- Preços precisam estar iguais no SaaS, landing, Stripe e material comercial.
- Trial precisa sempre liberar Premium, mas salvar plano escolhido para depois.
- Cancelamento precisa reduzir acesso corretamente.
- Pagamento recusado precisa mudar status para `past_due` ou `blocked`.

## Permissões

### Proprietário

Deve poder:

- Tudo.
- Configurar plano.
- Gerenciar funcionários.
- Ver financeiro.
- Cancelar/estornar venda.
- Alterar dados da empresa.
- Ver relatórios.

Não deve ser removido facilmente.

### Gerente

Deve poder:

- Produtos.
- Estoque.
- Vendas.
- Clientes.
- Fornecedores.
- Relatórios operacionais.
- Cancelar venda, se permitido.

Não deve poder:

- Assinatura.
- Dados sensíveis da conta.
- Trocar plano.
- Excluir empresa.
- Alterar proprietário.

### Caixa

Deve poder:

- Vender.
- Consultar produtos.
- Consultar cliente básico.
- Registrar recebimento conforme regra.

Não deve poder:

- Ver lucro.
- Ver custo.
- Ver assinatura.
- Ver relatório financeiro completo.
- Gerenciar funcionários.
- Alterar estoque livremente.

### Vendedor

Deve poder:

- Registrar vendas.
- Ver seus próprios resultados.
- Consultar produtos.
- Consultar clientes, se necessário.

Não deve poder:

- Ver caixa geral.
- Ver custo/lucro.
- Alterar estoque.
- Gerenciar planos.

---

# 7. Auditoria Stripe

## O que está correto

- Checkout Session em modo assinatura.
- Chave secreta fica em Edge Function.
- Frontend não deve expor `STRIPE_SECRET_KEY`.
- Webhook não exige JWT.
- Webhook valida assinatura da Stripe.
- Eventos são registrados em `billing_events`.
- Existe idempotência via `stripe_event_id`.
- `company_id` é usado em metadata.
- `stripe_customer_id`, `stripe_subscription_id`, `stripe_price_id` e período atual são salvos.
- Customer Portal existe.
- Cancelamento, atualização e pagamento falho estão sendo tratados no código.

## Eventos importantes cobertos

- `checkout.session.completed`
- `customer.subscription.created`
- `customer.subscription.updated`
- `customer.subscription.deleted`
- `customer.subscription.trial_will_end`
- `invoice.paid`
- `invoice.payment_succeeded`
- `invoice.payment_failed`
- `invoice.payment_action_required`
- `invoice.voided`
- `invoice.marked_uncollectible`
- `charge.refunded`
- `charge.dispute.created`

## Problemas e riscos

### Ambiente teste vs live

Você relatou erros anteriores de recurso de teste sendo usado com chave live. Isso acontece quando:

- customer de teste fica salvo no banco;
- subscription de teste fica salva no banco;
- price_id de teste fica em variável live;
- webhook live recebe objeto de teste ou vice-versa.

Obrigatório:

- Limpar todos os IDs Stripe de teste do banco de produção.
- Garantir que `STRIPE_SECRET_KEY` é live.
- Garantir que `STRIPE_WEBHOOK_SIGNING_SECRET` é live.
- Garantir que os `STRIPE_PRICE_ID_*` são live.

### SITE_URL não pode cair em localhost

Foi identificado fallback para localhost nas funções compartilhadas.

Risco:

- Stripe redirecionar cliente para `localhost`.
- Cliente cair em tela técnica.

Obrigatório:

- Configurar `SITE_URL` como domínio final do SaaS em produção.
- Não depender de fallback em ambiente live.

### Reembolso não bloqueia acesso automaticamente

O webhook registra eventos de reembolso/disputa, mas precisa ficar claro se isso altera ou não acesso.

Recomendação:

- Se houver reembolso total, marcar assinatura como bloqueada/cancelada conforme política.
- Exibir aviso interno para proprietário.

### Upgrade e downgrade precisam de teste real

O portal permite atualização, mas é preciso confirmar se:

- Stripe envia evento correto.
- Webhook atualiza `plan`.
- Limites mudam no sistema.
- Downgrade não quebra empresa com mais produtos/usuários do que o limite.

Regra recomendada para downgrade:

- Não apagar dados.
- Bloquear novos cadastros acima do limite.
- Avisar: "Sua empresa ultrapassa o limite do plano atual."

## Nota Stripe

Stripe: **7,2/10**

Boa estrutura técnica, mas precisa de validação live ponta a ponta, limpeza de IDs teste e consistência de preços/domínios.

---

# 8. Auditoria Vercel/produção

## Pontos positivos

- Produção responde com HTTPS.
- Headers importantes existem:
  - HSTS;
  - X-Content-Type-Options;
  - Referrer-Policy;
  - Permissions-Policy com câmera permitida para o próprio site;
  - CSP básica.
- Build recente finalizou com sucesso.
- Rotas legais existem.

## Problemas

### Cache de assets por 1 ano

`/assets/(.*)` usa cache imutável por 1 ano.

Isso é bom para performance, mas perigoso se os arquivos não têm hash real no nome.

Risco:

- Cliente continua usando JS antigo.
- Correção do scanner não chega ao celular.
- Login antigo continua aparecendo.

Obrigatório:

- Usar build com hash, ou
- Atualizar query version em todos os deploys, ou
- Reduzir cache enquanto o MVP muda rápido.

### Projeto local não está claramente ligado à Vercel

Não foi encontrado vínculo local claro `.vercel/project.json`.

Risco:

- Deploy manual para projeto errado.
- Landing e app divergentes.

Recomendação:

- Confirmar no painel Vercel o repo/branch de produção.
- Definir um domínio oficial.
- Separar landing e app apenas se houver URLs claras.

### Landing aponta para domínio antigo

Esse é o maior problema comercial de produção hoje.

## Nota Vercel

Vercel: **7,0/10**

Infra básica boa, mas precisa arrumar domínio, cache, variáveis e fluxo landing -> app.

---

# 9. Auditoria de segurança

## Riscos críticos

### XSS por HTML montado por string

Se dados digitados pelo usuário forem renderizados via `innerHTML` sem escape, existe risco real de injeção.

Severidade: **Crítica**

Correção:

- Escape central.
- `textContent` sempre que possível.
- Sanitização de campos livres.

### Funções SECURITY DEFINER expostas

Se qualquer RPC não validar cargo e empresa corretamente, um usuário autenticado pode tentar manipular dados indevidos.

Severidade: **Alta**

Correção:

- Revisar cada função.
- Testes de ataque.
- Logs de auditoria.

### Dependência de localStorage para experiência

LocalStorage pode ser alterado pelo usuário.

Severidade: **Alta se usado para segurança; média se usado só para UI**

Correção:

- Plano/cargo/permissão sempre do banco.
- Frontend apenas mostra/bloqueia visualmente.

## Riscos altos

- Sem rate limit específico para RPCs sensíveis.
- Sem teste automatizado de isolamento multiempresa.
- Dados pessoais de clientes exigem cuidado LGPD.
- Permissão de câmera precisa UX clara.
- Falta de logs de auditoria detalhados para operações críticas.

## Riscos médios

- CSP existe, mas precisa ser revisada após corrigir dependências externas.
- CDN externo do scanner pode falhar ou ser bloqueado; ideal manter vendor local.
- Mensagens de erro podem revelar detalhes técnicos se não forem tratadas.

## Nota segurança

Segurança: **6,1/10**

A base é boa por usar Supabase/RLS, mas antes de vender é obrigatório corrigir XSS e auditar RPCs.

---

# 10. Auditoria de performance

## Pontos positivos

- App estático é leve.
- Sem framework pesado.
- Vercel entrega rápido.
- Supabase tem índices úteis.

## Problemas

- Relatórios com limites fixos podem ficar incompletos.
- Tabelas grandes precisam paginação.
- Renderização por strings grandes pode ficar pesada.
- Scanner carrega biblioteca relativamente grande.
- Imagens/logo podem precisar otimização.
- Cache imutável sem hash pode entregar versão antiga.

## O que pode ficar lento

Com 100 empresas:

- Deve funcionar bem.

Com 1.000 empresas:

- Relatórios, vendas e estoque precisam paginação e filtros por data.

Com 10.000 produtos por empresa:

- Busca local e renderização de lista completa podem travar.
- Precisa busca paginada no banco.
- Scanner deve buscar por barcode direto no banco.

Obrigatório:

- Paginar produtos, vendas, clientes e fornecedores.
- Relatórios por intervalo no banco.
- Índices por `company_id + created_at`, `company_id + barcode`, `company_id + name`.

## Nota performance

Performance: **6,7/10**

Boa para MVP pequeno; precisa paginação e relatórios server-side para escala.

---

# 11. Auditoria UX/UI

## Pontos fortes

- Visual tem identidade.
- Verde comunica bem gestão/estoque.
- Menu lateral e inferior são fáceis de entender.
- Linguagem está mais simples que um ERP tradicional.
- Planos com nomes premium melhoram percepção.

## Problemas

- Alguns layouts mobile ainda cortam conteúdo.
- Hero do dashboard é grande demais para celular.
- Alguns textos técnicos ainda aparecem.
- Acentuação quebrada prejudica muito a percepção.
- Algumas telas têm muito card e espaço mal aproveitado.
- Tabelas precisam virar listas compactas no mobile.

## Recomendação de layout

Para mobile:

- Tela inicial mais compacta.
- Ações principais no topo:
  - Vender;
  - Produto;
  - Estoque;
  - Caixa.
- Cards menores.
- Menos texto em hero.
- Menu inferior com rolagem clara.

Para desktop:

- Conteúdo mais para a esquerda.
- Cards em grid fixo.
- Histórico ocupando mais largura.
- Tabelas sem rolagem lateral global.

## Nota UX/UI

UX/UI: **7,1/10**

Boa direção, mas precisa polimento mobile e consistência de texto.

---

# 12. Auditoria mobile/PWA

## Problemas relatados

- Usuário precisava ajustar zoom.
- Login cortava conteúdo.
- Dashboard cortava lateral.
- Scanner não lia.
- Modo escuro não persistia.
- Menu mobile não mostrava claramente mais opções.

## Situação esperada para lançamento

O cliente deve conseguir:

- Criar conta pelo celular.
- Entrar no app.
- Cadastrar produto.
- Escanear código.
- Fazer venda.
- Dar entrada no estoque.
- Consultar caixa.
- Sair e voltar mantendo tema e sessão.

## Obrigatório

- Testar em Android Chrome.
- Testar PWA instalado.
- Testar iPhone Safari.
- Testar largura 360px.
- Testar teclado aberto em formulários.
- Testar rolagem horizontal.
- Testar modal do scanner.

## Nota mobile

Mobile: **6,0/10**

É o ponto que mais precisa validação real, porque o público-alvo provavelmente usará celular.

---

# 13. Auditoria scanner QR Code/código de barras

## O que está bom

- Usa `html5-qrcode`.
- Existe componente reutilizável.
- Busca câmera traseira.
- Verifica ambiente seguro.
- Tem fallback manual.
- Limpa câmera ao fechar.
- Integra produtos, vendas e estoque.
- Busca por barcode com `company_id`.

## Problemas

- O usuário ainda relatou que no celular não funciona.
- Sem teste físico não é possível garantir.
- Barcode em produto real pode ser EAN-13, UPC ou Code128; precisa testar todos.
- PWA/iOS pode ter comportamento diferente.

## Correções recomendadas

- Adicionar botão de diagnóstico no modal:
  - "Tentar novamente";
  - "Escolher câmera";
  - "Digitar código manualmente".
- Mostrar permissão bloqueada com instrução curta.
- Garantir que o modal abre mesmo se a câmera falhar.
- Manter scanner local, sem depender de CDN.

## Checklist scanner

- Cadastro de produto com scanner.
- Venda com scanner.
- Entrada de estoque com scanner.
- Produto existente.
- Produto inexistente.
- Permissão negada.
- Abrir/fechar várias vezes.
- Android Chrome.
- PWA Android.
- Safari iPhone.
- HTTPS produção.

---

# 14. Auditoria dashboard e relatórios

## Métricas obrigatórias

- Vendas de hoje.
- Saldo do dia.
- Faturamento do mês.
- Produtos com estoque baixo.
- Produtos próximos ao vencimento.
- Produtos vencidos.
- Contas a receber.
- Últimas vendas.
- Vendas por forma de pagamento.
- Vendas por vendedor.

## Riscos

- Relatórios podem não considerar cancelamentos corretamente.
- Podem não considerar estornos.
- Podem não considerar desconto.
- Podem não considerar custo real.
- Podem ficar incompletos se o frontend buscar só os últimos N registros.

Obrigatório:

- Relatórios financeiros precisam vir do banco com filtros claros.
- Dashboard deve usar snapshots/RPCs, não arrays locais limitados.

---

# 15. Auditoria legal e comercial

## O que existe

- Termos.
- Privacidade.
- Reembolso.
- Contato.
- Planos.
- Stripe.
- Portal do cliente.

## O que precisa revisar antes de vender

- Dados reais da empresa responsável.
- E-mail de suporte.
- Política clara de cancelamento.
- Política clara de reembolso.
- Aviso de 15 dias grátis.
- Aviso de cobrança automática após trial.
- Comunicação clara sobre Nota Fiscal: "Em breve" ou "Em preparação".
- Se coleta CPF/CNPJ, política LGPD precisa estar coerente.

## Comercial

Preços têm bom potencial:

- Essencial: entrada acessível.
- Profissional: plano mais provável de conversão.
- Premium: âncora para empresas maiores.

Melhoria:

- Valorizar Profissional como "mais escolhido".
- Deixar Premium para várias empresas, auditoria e escala.
- Evitar prometer nota fiscal pronta se ainda não emite.

## Nota comercial

Potencial comercial: **8,0/10**

Produto tem mercado, dor real e preço plausível.

---

# Problemas críticos

1. Landing page aponta para domínio antigo.
2. Textos com acentuação quebrada no código.
3. Uso de `innerHTML` sem escape central.
4. Scanner ainda não validado em celular real.
5. Risco de cache entregar JS/CSS antigo.
6. Necessidade de validar Stripe live ponta a ponta.
7. Workspace local/Git precisa ficar consistente com produção.

# Problemas altos

1. RPCs `SECURITY DEFINER` precisam auditoria individual.
2. Relatórios com limites fixos podem mostrar dados incompletos.
3. Preços divergentes entre SaaS, landing e Stripe.
4. Produto com exclusão física em vez de inativação.
5. Validade por produto não atende perfeitamente mercados.
6. Downgrade precisa regra para empresas acima do limite.
7. Dados pessoais exigem cuidados LGPD.

# Problemas médios

1. Índices redundantes.
2. Colunas antigas.
3. Migrations com nome duplicado.
4. PWA precisa teste real.
5. Empty states e loading states precisam padronização.
6. Tabelas mobile precisam virar cards/listas.
7. Precisa melhorar onboarding.

# Problemas baixos

1. Ajustes visuais finos.
2. Padronização de textos.
3. Melhorias em ícones.
4. Melhor hierarquia em alguns cards.
5. Microcopy mais amigável.

---

# Correções obrigatórias antes do lançamento

1. Corrigir links da landing para o domínio oficial do SaaS.
2. Corrigir acentuação quebrada em todos os arquivos.
3. Implementar escape/sanitização para dados renderizados no HTML.
4. Validar Stripe live:
   - checkout;
   - trial;
   - webhook;
   - portal;
   - cancelamento;
   - upgrade;
   - downgrade.
5. Configurar `SITE_URL` de produção nas Edge Functions.
6. Garantir que todas as chaves Stripe são live em produção.
7. Testar scanner em celular real.
8. Resolver cache de assets.
9. Versionar todo o código no GitHub.
10. Rodar testes multiempresa e permissões por cargo.

---

# Checklist final de lançamento

## SaaS

- [ ] Login mobile funcionando.
- [ ] Cadastro sem duplicar empresa.
- [ ] Funcionário entra apenas na empresa correta.
- [ ] Produtos cadastram, editam e inativam.
- [ ] Venda baixa estoque.
- [ ] Venda entra no caixa.
- [ ] Estorno reverte estoque/caixa.
- [ ] Fiado entra em contas a receber.
- [ ] Dashboard bate com banco.
- [ ] Relatórios batem com banco.
- [ ] Textos PT-BR revisados.

## Supabase

- [ ] RLS ativo em todas as tabelas sensíveis.
- [ ] Todas as RPCs validam cargo e empresa.
- [ ] Índices revisados.
- [ ] Dados de teste removidos.
- [ ] Funções antigas removidas ou documentadas.
- [ ] Backup ativado conforme plano.
- [ ] Logs revisados.

## Stripe

- [ ] Produtos live criados.
- [ ] Preços live corretos.
- [ ] Price IDs live nas secrets.
- [ ] Webhook live configurado.
- [ ] Eventos necessários selecionados.
- [ ] Customer Portal configurado.
- [ ] Trial de 15 dias configurado no fluxo.
- [ ] Checkout testado com cartão real ou modo live controlado.
- [ ] Cancelamento testado.
- [ ] Pagamento recusado testado.

## Vercel

- [ ] Domínio oficial definido.
- [ ] HTTPS ativo.
- [ ] Variáveis de produção revisadas.
- [ ] Deploy conectado ao GitHub certo.
- [ ] Cache ajustado.
- [ ] PWA testado.
- [ ] Landing aponta para app correto.
- [ ] Logs sem erro.

## Segurança

- [ ] Escape de HTML.
- [ ] Sem secrets no frontend.
- [ ] Sem tela localhost em produção.
- [ ] CSP revisada.
- [ ] CORS revisado.
- [ ] Rate limit planejado.
- [ ] Auditoria de ações críticas.
- [ ] Teste de usuário tentando acessar outra empresa.

## Mobile

- [ ] Android Chrome.
- [ ] Android PWA.
- [ ] iPhone Safari.
- [ ] iPhone PWA.
- [ ] Scanner.
- [ ] Menu inferior.
- [ ] Sem zoom manual.
- [ ] Sem rolagem lateral global.
- [ ] Tema escuro persistente.

## Legal

- [ ] Termos revisados.
- [ ] Privacidade revisada.
- [ ] Reembolso revisado.
- [ ] Contato real.
- [ ] Aviso de trial.
- [ ] Aviso de cobrança recorrente.
- [ ] LGPD para CPF/CNPJ.

## Comercial

- [ ] Planos claros.
- [ ] Preços iguais em todos os lugares.
- [ ] Landing revisada.
- [ ] E-mail de suporte.
- [ ] Processo de onboarding.
- [ ] Primeiro cliente piloto escolhido.

---

# Notas

| Área | Nota |
| --- | ---: |
| SaaS | 7,0 |
| Frontend | 6,4 |
| Backend/Lógica | 7,3 |
| Banco de Dados | 7,7 |
| Stripe | 7,2 |
| Vercel | 7,0 |
| Segurança | 6,1 |
| Performance | 6,7 |
| Mobile | 6,0 |
| UX/UI | 7,1 |
| Escalabilidade | 6,6 |
| Potencial Comercial | 8,0 |
| Nota Geral | 6,8 |

## Nota geral

**6,8/10**

O ESTOQ tem potencial real e já passou da fase de ideia. Mas ainda precisa de uma rodada forte de correções antes de ser vendido em escala.

---

# Plano de ação

## Prioridade 1 — Corrigir antes de vender

1. Corrigir domínio da landing para o SaaS oficial.
2. Corrigir todos os textos com acentuação quebrada.
3. Implementar escape de HTML para dados do usuário.
4. Revisar e testar Stripe live de ponta a ponta.
5. Configurar `SITE_URL` produção nas Edge Functions.
6. Resolver cache de assets.
7. Testar scanner em celular real.
8. Confirmar GitHub/Vercel usando o código atual.
9. Testar permissões por cargo.
10. Testar isolamento multiempresa.

## Prioridade 2 — Corrigir antes de divulgar

1. Criar testes E2E para fluxos principais.
2. Melhorar relatórios com paginação/filtros no banco.
3. Trocar exclusão de produto por inativação.
4. Melhorar onboarding pós-cadastro.
5. Padronizar loading, empty e error states.
6. Revisar Customer Portal e mensagens de cancelamento.
7. Melhorar UX mobile em telas densas.

## Prioridade 3 — Melhorias pós-lançamento

1. Controle por lote/validade.
2. Desconto automático por vencimento.
3. Relatórios avançados.
4. Exportação de planilha.
5. Auditoria avançada por usuário.
6. Histórico de preço.
7. Painel de comissão de vendedores.
8. Fechamento de caixa completo.

## Prioridade 4 — Futuro

1. Nota fiscal integrada.
2. Integração com maquininha.
3. API pública para estoque.
4. Multi-filial avançado.
5. Integrações com marketplaces.
6. BI avançado.
7. Aplicativo nativo.

---

# Conclusão final

O ESTOQ está no caminho certo e tem potencial comercial forte. A proposta é boa, o preço é plausível, o público existe e o produto resolve uma dor real.

Mas hoje o risco principal não é falta de funcionalidade. O risco principal é **confiabilidade de lançamento**:

- links errados;
- cache antigo;
- mobile instável;
- scanner sem validação real;
- textos quebrados;
- Stripe live ainda precisando teste final;
- segurança de renderização e RPCs precisando auditoria.

Depois das correções de prioridade 1, o ESTOQ pode entrar em beta com clientes reais selecionados. Depois das prioridades 1 e 2, ele começa a ficar pronto para divulgação mais ampla.
