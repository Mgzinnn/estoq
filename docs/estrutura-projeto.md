# Estrutura do projeto ESTOQ

Este repositório mantém o SaaS principal, a estrutura Supabase, páginas legais, testes e documentação em um único projeto.

## Estrutura atual

```text
estoq/
  landing/               # Landing Page comercial do ESTOQ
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
/landing           -> Landing Page comercial
/                  -> App principal do ESTOQ
/termos            -> Termos de uso
/privacidade       -> Política de privacidade
/reembolso         -> Política de reembolso
/contato           -> Página de contato
```

## Por que manter um único repositório

Neste momento, um único repositório é a melhor opção porque:

- simplifica o controle de versão;
- facilita o deploy na Vercel;
- mantém frontend, Supabase e documentação juntos;
- reduz risco de perder arquivos importantes;
- é mais simples para uma equipe pequena.

## Próxima evolução recomendada

Quando o app crescer, a estrutura ideal será:

```text
estoq/
  apps/
    web/                 # App principal

  packages/
    shared/              # Planos, permissões, formatadores e constantes

  supabase/
  tests/
  docs/
  tools/
```

Novas páginas públicas podem ser criadas em etapa própria, com domínio, deploy e fluxo de compra bem definidos.
