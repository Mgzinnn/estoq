# ESTOQ

SaaS para pequenos comércios controlarem estoque, vendas, caixa, clientes, fornecedores e assinaturas.

## Links principais

- App: `/`
- Landing page: `/landing`
- Termos: `/termos`
- Privacidade: `/privacidade`
- Reembolso: `/reembolso`
- Contato: `/contato`

## Organização

```text
apps/landing/      Página pública de vendas
assets/            Aplicação principal do SaaS
supabase/          Migrations e Edge Functions
legal/             Páginas legais
tests/             Validações do projeto
docs/              Documentação e auditorias
```

## Desenvolvimento local

Use o atalho `iniciar-controle-facil.bat` ou rode o servidor local configurado no projeto.

## Validação

```bash
npm test
```

## Deploy

O deploy é feito pela Vercel a partir da branch `main`.

As rotas públicas e headers de segurança ficam em `vercel.json`.
