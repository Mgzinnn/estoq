# Auditoria completa do ESTOQ

Data: 04/06/2026  
Projeto local auditado: `C:\Users\Matheus\OneDrive\Área de Trabalho\controle-facil`  
Produção verificada: `https://estoq-oxkw.vercel.app` e `https://landpage-j1s8.vercel.app`

## Resumo executivo

O ESTOQ ainda não está pronto para lançamento aberto com clientes pagantes sem acompanhamento. O produto tem uma base boa, visual forte, fluxo principal bem encaminhado e uma arquitetura viável para pequenos comércios, mas existem riscos reais em cadastro pós-pagamento, páginas legais em produção, configuração Stripe em modo live, usuários órfãos no Supabase Auth, testes mobile/scanner e governança de deploy.

Minha recomendação é: lançar apenas em beta controlado depois de corrigir os itens de Prioridade 1. Para vender em tráfego aberto, ainda falta blindar o fluxo Landing Page -> Stripe -> Supabase -> criação da empresa -> login.

## O que foi verificado

- Código local do SaaS, landing page, CSS, scripts, Supabase Edge Functions e migrations.
- Deploys Vercel dos projetos `estoq-oxkw` e `landpage-j1s8`.
- Supabase: tabelas, constraints, RLS, migrations, Edge Functions, advisors, contagem de dados e integridade básica.
- Stripe: código local de integração, Buy Buttons da landing page, Edge Functions de checkout/webhook/portal/sync.
- Testes locais: `npm run test` passou, mas são testes estáticos, não testes reais de navegador.

Limitação importante: a listagem direta de produtos, preços, assinaturas e clientes Stripe pelo conector não funcionou nesta sessão. A análise Stripe foi feita pelo código, Supabase, Vercel e pelo comportamento reportado. As configurações do painel Stripe precisam ser conferidas manualmente na checklist.

## Pontos fortes

- Produto tem foco comercial claro: estoque, venda, caixa, cliente, fornecedor e assinatura.
- Visual do app já passa sensação de SaaS moderno.
- Supabase tem estrutura multiempresa com `company_id` nas tabelas principais.
- RLS está habilitado nas tabelas relevantes.
- O fluxo de venda/estoque usa RPC transacional em `register_sale_cart`, com baixa de estoque, item da venda, movimento de caixa/fiado e bloqueio de estoque insuficiente.
- Stripe usa webhook com validação de assinatura.
- Edge Functions importantes existem: checkout, webhook, portal, sync checkout e sync subscription.
- Plano em teste aplica acesso Premium durante o trial no banco.
- Scanner já tem componente, fallback manual e tentativa de câmera traseira.
- Produção do app não exibe mais a tela antiga de "Abrir servidor local".

## Problemas críticos

### 1. Cadastro pós-pagamento ainda é o maior risco

O fluxo com Stripe Buy Button depende do e-mail usado na Stripe ser reivindicado depois no cadastro. Se o webhook não criar o registro pendente, se o e-mail for diferente, se o Price ID não estiver mapeado ou se o usuário já existir no Auth sem empresa, o cliente pagante fica preso.

Foi encontrado no Supabase Auth:

- 2 usuários em `auth.users`.
- 0 empresas.
- 0 vínculos em `company_users`.
- Ou seja: existem contas de autenticação sem empresa.

Isso explica mensagens como:

- "User already registered"
- "Este e-mail ainda não está vinculado a nenhuma empresa..."

Risco: cliente paga e não consegue acessar. Isso impede lançamento aberto.

### 2. Páginas legais em produção retornam 404

Verificado:

- `https://landpage-j1s8.vercel.app/termos` retorna 404.
- `https://landpage-j1s8.vercel.app/privacidade` retorna 404.
- `https://landpage-j1s8.vercel.app/contato` retorna 404.
- `https://estoq-oxkw.vercel.app/termos` retorna 404.

Risco: baixa confiança, problema comercial, problema legal/LGPD e maior chance de contestação.

### 3. Stripe live precisa de conferência final

O código local depende das variáveis:

- `STRIPE_PRICE_STARTER`
- `STRIPE_PRICE_PROFESSIONAL`
- `STRIPE_PRICE_PREMIUM`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `SUPABASE_SERVICE_ROLE_KEY`
- `SITE_URL`

Se os Price IDs live não baterem exatamente com os preços dos Buy Buttons, o webhook pode mapear plano errado. O código usa fallback para `professional` quando não reconhece o plano, o que pode liberar plano incorreto.

Risco: cobrança correta na Stripe, mas plano errado no SaaS.

### 4. Código local não está versionado de forma confiável

O repositório local está sem commits e muitos arquivos aparecem como não rastreados. A Vercel está publicando a partir do GitHub, mas o estado local não está claramente sincronizado com produção.

Risco: corrigir localmente e produção continuar antiga; perder alterações; dificuldade de rollback.

### 5. Scanner ainda não está comprovado em mobile real

O código tenta abrir câmera, usar `html5-qrcode`, câmera traseira, HTTPS e fallback manual. Porém os relatos mostram que no celular o scanner ainda não lê de forma confiável.

Risco: função vendida como diferencial não funcionar em loja real.

## Problemas altos

### Supabase Security Advisors

O Supabase apontou:

- `stripe_pending_subscriptions` com RLS habilitado e sem policy. A tabela está com permissões revogadas para usuários comuns, mas o advisor continuará alertando.
- Muitas funções `SECURITY DEFINER`. Algumas são necessárias, mas precisam ser revisadas uma por uma para garantir validação de usuário, empresa e cargo.
- Proteção contra senhas vazadas está desativada.
- Políticas permissivas múltiplas em `company_users`, `product_batches` e `products`.

### Índices faltando

O Supabase apontou índices faltando em:

- `product_batches.product_id`
- `stripe_pending_subscriptions.claimed_company_id`

Também existem muitos índices "unused", mas como o banco está praticamente vazio, isso não é prova para remover agora.

### Produto usa exclusão física

Produtos têm relação com vendas e movimentos. Excluir produto fisicamente pode falhar por chave estrangeira ou quebrar histórico se for forçado no futuro. Para ERP, o correto é inativar produto.

### Relatórios e dashboard podem ficar incompletos em escala

Várias consultas carregam limites fixos, como 200 ou 500 registros. Isso é aceitável no MVP, mas relatórios de mês/ano podem ficar errados quando a loja crescer.

### Landing Page e app são projetos separados

Existem dois projetos Vercel diferentes. Isso funciona, mas aumenta risco de domínio errado, link antigo, página legal faltando e divergência visual.

## Problemas médios

- O app é SPA estático com JavaScript modular, não React/Vite, apesar de conversas anteriores citarem React/Vite.
- Não há suíte real de testes E2E para cadastro, venda, estoque, caixa e assinatura.
- Não há monitoramento de erro do frontend.
- Não há teste automatizado de scanner.
- Não há rate limit próprio para ações sensíveis.
- `localStorage` guarda estado, plano, empresa ativa e dados operacionais. O banco/RLS precisa continuar sendo a fonte real de segurança.
- CSP permite CDNs externas para fallback do scanner, o que é prático, mas aumenta superfície de risco.
- Permissões por cargo existem, mas precisam de teste real por perfil.
- Mobile teve muitas melhorias, mas prints reais ainda mostram cortes/zoom e barras em alguns dispositivos.

## Auditoria por área

### SaaS e frontend

O frontend está organizado em `assets/js`, `assets/js/views`, `assets/js/services` e `assets/css`. A separação está razoável para MVP, mas o projeto já está grande para JavaScript sem tipagem. A manutenção vai ficar mais difícil conforme adicionar NF, API externa, múltiplas lojas e integrações.

Telas principais estão implementadas, mas precisam de teste real de fluxo:

- Cadastro completo.
- Login após pagamento.
- Criar produto.
- Entrada de estoque.
- Venda com baixa automática.
- Fiado.
- Estorno/cancelamento.
- Caixa diário.
- Relatórios.
- Scanner em produto/venda/estoque.

O maior problema visual é mobile: cards grandes, cabeçalhos com texto longo, menu inferior ocupando área útil e alguns layouts ainda podem provocar rolagem horizontal ou cortes em iPhone/Android.

### Cadastro e login

O login protege usuários sem empresa, o que é correto para segurança. O problema é a falta de fluxo de recuperação quando um usuário fica no Auth sem empresa. O sistema precisa oferecer uma rota segura:

- Se o usuário existe no Auth e não tem empresa, tentar reivindicar assinatura pendente pelo e-mail.
- Se não houver assinatura pendente, explicar claramente e permitir suporte.
- Se for proprietário que acabou de pagar, não deixar preso.

### Produtos

Campos importantes existem: nome, categoria, SKU, código de barras, custo, venda, estoque mínimo, validade, desconto por validade e fornecedor em algum nível.

Melhorias obrigatórias:

- Trocar exclusão física por `active = false`.
- Garantir unicidade de SKU por empresa, se ainda não estiver forte.
- Usar normalização para barcode e documentos.
- Criar histórico de alteração de preço.

### Estoque

O estoque tem boa base: entradas, saídas, ajustes, histórico e movimentações. O ponto forte é a venda transacional com baixa automática.

Riscos:

- Se algum fluxo ainda atualizar `products.quantity` direto pelo frontend, pode gerar inconsistência.
- Inventário físico/conferência ainda precisa amadurecer.
- Lotes/validade estão encaminhados, mas precisam de UI e relatórios consistentes.

### Vendas

Venda rápida com carrinho, forma de pagamento, cliente, vendedor, fiado e baixa automática é um bom MVP.

Riscos:

- Cancelamento/estorno deve ser sempre via RPC com senha/permissão forte.
- Venda fiado precisa refletir em contas a receber e caixa apenas quando receber.
- Relatórios devem excluir ou destacar vendas canceladas.

### Caixa

Caixa tem entradas, saídas, saldo e filtro por data. Para uso real, falta amadurecer:

- Fechamento de caixa por operador.
- Diferença de caixa.
- Sangria/suprimento.
- Separação clara por dinheiro, Pix, crédito e débito.
- Estorno afetando caixa corretamente.

### Clientes e fornecedores

Para MVP está bom. Para mercado/mercearia, fornecedor é importante principalmente para compra, reposição e custo. O layout precisa continuar compacto no mobile.

### Vendedores e comissão

Existe base de vendedor/comissão, mas ainda precisa:

- Regra clara de comissão.
- Comissão por venda paga, não apenas venda criada.
- Relatório por vendedor.
- Estorno abatendo comissão.

## Banco de dados

### Pontos corretos

- Estrutura multiempresa existe.
- Tabelas principais têm `company_id`.
- Chaves estrangeiras existem.
- Checks importantes existem.
- `products` tem unicidade de barcode por empresa.
- `company_users` tem unicidade por empresa/e-mail e empresa/user_id.
- Venda e estoque usam transação no banco.

### Pontos críticos

- Existem usuários Auth sem empresa.
- Não há dados de negócio no banco, então o sistema está limpo, mas os dois usuários órfãos precisam ser removidos ou vinculados.
- Funções `SECURITY DEFINER` precisam de revisão formal.
- O fluxo Buy Button depende de `stripe_pending_subscriptions`.
- Sem testes automatizados de RLS, não dá para afirmar segurança multiempresa com nota alta.

### Índices recomendados

- `product_batches(product_id)`.
- `stripe_pending_subscriptions(claimed_company_id)`.
- Índices compostos para relatórios:
  - `sales(company_id, created_at)`.
  - `sales(company_id, status, created_at)`.
  - `cash_movements(company_id, movement_date)`.
  - `stock_movements(company_id, created_at)`.
  - `products(company_id, active, quantity)`.
  - `products(company_id, expires_at)` ou tabela de lotes com validade.

## Multiempresa e segurança

A base está no caminho certo, mas precisa de validação prática. Ataques que devem ser testados:

- Alterar `company_id` no frontend e tentar cadastrar produto.
- Chamar RPC de venda com produto de outra empresa.
- Alterar empresa ativa no localStorage.
- Tentar consultar venda de outra empresa.
- Tentar usar função de gerente como caixa.
- Tentar criar funcionário acima do limite do plano.
- Tentar usar recursos premium com assinatura cancelada.

O frontend nunca deve ser considerado fonte de verdade para plano, cargo ou empresa. Isso precisa ser sempre validado no banco ou Edge Function.

## Planos e permissões

Estratégia comercial atual:

- Essencial: até 150 produtos, 2 usuários, 1 empresa.
- Profissional: até 300 produtos, 5 usuários, 1 empresa.
- Premium: ilimitado e várias empresas.
- Trial: 15 dias com acesso Premium.

Essa estratégia é boa para conversão. O cliente experimenta tudo e depois cai no plano escolhido.

Risco: se o plano escolhido após trial não estiver salvo de forma confiável no banco/Stripe, ele pode permanecer Premium ou cair em plano errado.

Recomendação:

- Salvar `selected_plan_after_trial`.
- Salvar `trial_ends_at`.
- Salvar `subscription_status`.
- Bloquear por backend quando expirar.
- Mostrar aviso 5 dias, 3 dias e 1 dia antes de terminar o teste.

## Stripe

### O que está bom

- Checkout por Edge Function está bem mais seguro que criar checkout no frontend.
- Webhook valida assinatura.
- Customer Portal existe.
- Sync manual existe.
- Billing events existem.
- Há tratamento para assinatura criada, atualizada, deletada, invoice paga/falha e reembolso/disputa.

### O maior risco

A landing page usa Stripe Buy Buttons. Buy Button é simples, mas é mais difícil de controlar metadata, company_id, plano escolhido e criação da empresa.

Para MVP, pode funcionar se você testar muito bem:

1. Cliente compra na landing.
2. Webhook cria `stripe_pending_subscriptions`.
3. Cliente cadastra com mesmo e-mail.
4. Sistema reivindica a assinatura pendente.
5. Empresa e proprietário são criados.

Para produto profissional, recomendo migrar a landing para:

1. Cliente informa nome, e-mail, empresa e plano.
2. Seu backend cria a Checkout Session.
3. A Stripe recebe metadata confiável.
4. O webhook sabe exatamente qual empresa/plano criar.

## Vercel e produção

### O que está bom

- App e landing estão publicados e respondendo 200.
- HTTPS está ativo.
- Headers de segurança existem no app.
- PWA existe.

### Problemas

- Páginas legais 404.
- Projetos separados aumentam risco de link errado.
- Local não tem `.vercel/project.json`.
- O código local não parece commitado/sincronizado.
- `siteUrl()` no código ainda tem fallback antigo; deve ser sempre variável de ambiente em produção.

## Performance

Para primeiras lojas, a performance deve ser aceitável. Para crescer, os gargalos serão:

- Relatórios puxando listas grandes para o frontend.
- Tabelas sem paginação real.
- Dashboard com cálculos no cliente.
- LocalStorage ficando grande.
- Sem cache controlado por consultas.
- Sem virtualização de listas.

Antes de 100 empresas, ainda é administrável. Antes de 1.000 empresas, relatórios devem virar RPCs/views agregadas no banco.

## UX/UI

O ESTOQ tem potencial visual bom. O problema é que algumas telas ainda tentam mostrar muita coisa ao mesmo tempo. Para pequeno comércio, o ideal é:

- Caixa vê venda rápida, scanner, carrinho e pagamento.
- Proprietário vê dashboard, caixa, relatórios, usuários, assinatura e ajustes.
- Gerente vê operação.
- Vendedor vê venda e clientes, sem financeiro sensível.

O app deve evitar termos técnicos como Stripe, Supabase, webhook, Edge Function e "retorno seguro" para o cliente final. Use textos como:

- "Pagamento seguro"
- "Assinatura ativa"
- "Estamos atualizando seu plano"
- "Gerenciar assinatura"

## Legal e comercial

Antes de vender, precisam estar no ar:

- Termos de Uso.
- Política de Privacidade.
- Política de Reembolso.
- Página de Contato.
- E-mail de suporte.
- Política clara do teste grátis.
- Política clara de cancelamento.
- Aviso claro de "Nota Fiscal em breve" se não emite ainda.

Sem isso, a Stripe pode aprovar tecnicamente, mas o negócio fica vulnerável a contestação e perda de confiança.

## Checklist de lançamento

### SaaS

- Corrigir fluxo de usuário Auth sem empresa.
- Testar compra -> cadastro -> login -> venda real.
- Testar funcionário, gerente, caixa e vendedor.
- Confirmar que assinatura cancelada bloqueia corretamente.
- Criar empty states e mensagens de erro claras.
- Garantir que nenhum botão importante fique sem ação.

### Supabase

- Remover ou reparar usuários Auth sem empresa.
- Corrigir advisors de segurança/performance prioritários.
- Ativar leaked password protection.
- Revisar funções `SECURITY DEFINER`.
- Criar índices faltantes.
- Testar RLS tentando acessar dados de outra empresa.
- Configurar backups e rotina de restauração.

### Stripe

- Conferir Price IDs live.
- Conferir webhook live apontando para `stripe-webhook`.
- Conferir eventos do webhook.
- Conferir Customer Portal.
- Conferir e-mails de cobrança, falha e cancelamento.
- Fazer teste real de baixo valor ou cupom 100%.
- Confirmar que trial, upgrade, downgrade e cancelamento atualizam Supabase.

### Vercel

- Corrigir páginas legais 404.
- Configurar domínio final.
- Garantir `SITE_URL` correto.
- Garantir que app e landing apontam para domínios corretos.
- Confirmar que produção usa o último commit do GitHub.
- Verificar logs de build/runtime.

### Segurança

- Não expor secret keys no frontend.
- Remover dependência de plano/cargo no localStorage para decisões críticas.
- Testar RLS.
- Revisar permissões por cargo.
- Adicionar monitoramento de erros.
- Adicionar logs de auditoria para ações sensíveis.

### Mobile

- Testar Android Chrome.
- Testar Android PWA.
- Testar iPhone Safari.
- Testar iPhone PWA.
- Testar scanner em produto, venda e estoque.
- Testar teclado em campos de preço, quantidade e data.
- Verificar rolagem horizontal.

### Legal e comercial

- Subir Termos, Privacidade, Reembolso e Contato.
- Definir suporte.
- Definir política de cancelamento.
- Definir promessa correta sobre Nota Fiscal.
- Ajustar textos dos planos.

## Notas

- SaaS: 6.8/10
- Frontend: 6.5/10
- Backend/lógica: 7.0/10
- Banco de dados: 7.0/10
- Stripe: 5.8/10
- Vercel/produção: 5.8/10
- Segurança: 6.0/10
- Performance: 5.8/10
- Mobile/PWA: 5.8/10
- UX/UI: 7.0/10
- Escalabilidade: 5.5/10
- Potencial comercial: 8.0/10
- Nota geral: 6.3/10

## Plano de ação

### Prioridade 1 — Corrigir antes de vender

1. Corrigir páginas legais 404 na landing e/ou app.
2. Remover ou reparar usuários Auth sem empresa.
3. Testar fluxo completo live: landing -> Stripe -> webhook -> Supabase -> cadastro -> login.
4. Conferir Price IDs live nas secrets do Supabase.
5. Configurar `SITE_URL` final nas Edge Functions.
6. Garantir que GitHub, Vercel e código local estão sincronizados.
7. Testar scanner em celular real com HTTPS/PWA.
8. Ativar proteção contra senhas vazadas no Supabase.

### Prioridade 2 — Corrigir antes de divulgar

1. Migrar Buy Button da landing para Checkout Session criada pelo backend, ou criar pré-cadastro antes do checkout.
2. Criar testes E2E dos fluxos principais.
3. Corrigir advisors de Supabase.
4. Trocar exclusão física de produto por inativação.
5. Criar paginação e relatórios agregados no banco.
6. Melhorar recuperação de pagamento recusado e aviso de fim de trial.

### Prioridade 3 — Melhorias pós-lançamento

1. Monitoramento de erro e analytics.
2. Fechamento de caixa completo.
3. Relatórios por vendedor e comissão liquidada.
4. Histórico de alteração de preço.
5. Exportação/importação mais guiada.
6. API para integração de estoque com terceiros.

### Prioridade 4 — Futuro

1. Integração fiscal real.
2. Multiestoque por loja/depósito.
3. Etiquetas e impressão.
4. Integrações com marketplaces/PDV.
5. Automação de compras por estoque mínimo.

