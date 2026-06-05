# Estrutura do projeto ESTOQ

Este repositório usa uma organização simples para facilitar o lançamento. A prioridade agora é manter o SaaS e a landing funcionando com segurança na Vercel.

## Estrutura atual

```text
estoq/
  landing/               # Página de vendas pública do ESTOQ

  assets/                # Aplicação principal do SaaS
    css/
    img/
    js/
    vendor/

  legal/                 # Páginas legais usadas por rotas curtas
  supabase/              # Banco, migrations e Edge Functions
  tests/                 # Testes e validações de produção
  docs/                  # Documentação técnica e auditorias

  index.html             # Entrada do app principal
  manifest.webmanifest   # PWA do app
  vercel.json            # Rotas, headers e deploy na Vercel
  package.json           # Scripts e dependências
```

## Rotas principais

```text
/                  -> App principal do ESTOQ
/landing           -> Página de vendas
/landing/*         -> Arquivos da landing
/termos            -> Termos de uso
/privacidade       -> Política de privacidade
/reembolso         -> Política de reembolso
/contato           -> Página de contato
```

## Por que manter um único repositório

Neste momento, um único repositório é a melhor opção porque:

- simplifica o controle de versão;
- facilita o deploy na Vercel;
- mantém frontend, landing, Supabase e documentação juntos;
- reduz risco de perder arquivos importantes;
- é mais simples para uma equipe pequena.

## Próxima evolução recomendada

Quando o app crescer, a estrutura ideal será:

```text
estoq/
  apps/
    web/                 # App principal
    landing/             # Página de vendas

  packages/
    shared/              # Planos, permissões, formatadores e constantes

  supabase/
  tests/
  docs/
  tools/
```

O app principal e a landing continuam em caminhos simples nesta fase para evitar quebrar rotas, PWA, Stripe e deploy. A migração para `apps/web` e `apps/landing` deve ser feita em uma etapa própria, com build configurado e teste completo de produção.
