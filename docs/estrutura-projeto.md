# Estrutura do projeto ESTOQ

Este repositório mantém o SaaS principal, a landing comercial, a estrutura Supabase, páginas legais, testes e documentação técnica em um único projeto.

## Estrutura atual

```text
estoq/
  assets/                # Aplicação principal do SaaS
    css/
    img/
    js/
    vendor/

  landing/               # Landing Page comercial do ESTOQ
  legal/                 # Páginas legais usadas por rotas curtas
  supabase/              # Banco, migrations e Edge Functions
  tests/                 # Testes e validações de produção
  docs/                  # Documentação técnica

  index.html             # Entrada do app principal
  manifest.webmanifest   # PWA do app
  vercel.json            # Rotas, headers e deploy na Vercel
  package.json           # Scripts e dependências
```

## Rotas principais

```text
/landing           -> Landing Page comercial
/                  -> App principal do ESTOQ
/termos            -> Termos de uso
/privacidade       -> Política de privacidade
/reembolso         -> Política de reembolso
/contato           -> Página de contato
```

## O que deve permanecer junto

Por enquanto, um único repositório ainda é a opção mais simples e segura para o ESTOQ porque mantém app, landing, Supabase, Stripe, páginas legais e testes no mesmo histórico.

Quando o produto crescer e tiver mais pessoas trabalhando nele, a próxima evolução recomendada será separar em uma estrutura parecida com:

```text
estoq/
  apps/
    web/                 # App principal
    landing/             # Site comercial

  packages/
    shared/              # Planos, permissões, formatadores e constantes

  supabase/
  tests/
  docs/
  tools/
```
