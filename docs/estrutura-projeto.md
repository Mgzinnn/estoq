# Estrutura do projeto ESTOQ

Este repositório usa uma organização de monorepo simples. A ideia é manter tudo em um único GitHub no início, mas separar as partes do produto para facilitar manutenção, deploy e crescimento.

## Estrutura atual

```text
estoq/
  apps/
    landing/              # Página de vendas pública do ESTOQ

  assets/                 # Aplicação principal do SaaS
    css/
    img/
    js/
    vendor/

  legal/                  # Páginas legais usadas por rotas curtas
  supabase/               # Banco, migrations e Edge Functions
  tests/                  # Testes e validações de produção
  docs/                   # Documentação técnica e auditorias

  index.html              # Entrada do app principal
  manifest.webmanifest    # PWA do app
  vercel.json             # Rotas, headers e deploy na Vercel
  package.json            # Scripts e dependências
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
    web/                  # App principal
    landing/              # Página de vendas

  packages/
    shared/               # Planos, permissões, formatadores e constantes

  supabase/
  tests/
  docs/
  tools/
```

O app principal ainda está na raiz para evitar quebrar rotas, PWA e arquivos estáticos nesta fase. A migração para `apps/web` deve ser feita em uma etapa própria, com teste completo de deploy, login, scanner, Stripe e PWA.
