# Controle de Estoque — Projeto C

Aplicação web full-stack para controle de inventário de loja em tempo real, construída com **Next.js 15 (App Router)**, **React 19**, **TypeScript**, **Drizzle ORM** e **Neon PostgreSQL**.

Baseada no **Projeto C — Controle de Estoque** (preços em centavos, movimentações atômicas no PostgreSQL e alertas de estoque mínimo) e evoluída com navegação lateral de aplicativo, tela dedicada de reposição inteligente, histórico auditável de entradas/saídas, painéis deslizantes (drawers) e exportação CSV.

> **Demonstração online (acesso rápido):** [https://rafel057.github.io/controle-de-estoque/](https://rafel057.github.io/controle-de-estoque/)  
> *(Esta versão online é uma **demo estática no navegador** com persistência temporária via `localStorage`. Para utilizar todas as funcionalidades do back-end — API REST, movimentações atômicas e persistência real em PostgreSQL com Neon + Drizzle ORM — clone o repositório e siga as instruções em [Como executar localmente](#como-executar-localmente).)*

![Prévia do painel Controle de Estoque](docs/preview.png)

## Funcionalidades

- **App Shell com barra lateral fixa:** navegação direta entre **Produtos**, **Reposição** (com contador de alertas) e **Movimentações**, além de ferramentas (**Exportar CSV**, **Restaurar demo**), indicador do banco e alternador de tema claro/escuro.
- **Indicadores unificados:** valor total em estoque (`R$`), ticket médio por unidade, quantidade de produtos ativos, total de unidades e filtro rápido de itens abaixo do mínimo.
- **Distribuição por categoria:** barra horizontal segmentada e interativa (clique em uma categoria para filtrar o catálogo).
- **Gestão completa de produtos (CRUD):** criação e edição via **painel lateral deslizante (drawer)** com nome, categoria, SKU (com gerador automático), preço unitário em reais (armazenado em centavos) e estoque mínimo.
- **Controle de quantidade inline e em lote:** ajuste instantâneo `− [qtd] +` direto na tabela e drawer **Movimentar em lote** com prévia de saldo e motivo/observação.
- **Tela dedicada de Reposição:** lista apenas os itens esgotados ou abaixo do mínimo com custo estimado e botão de 1 clique (`Repor +X un.`).
- **Histórico auditável (`movimentacoes`):** registro cronológico de cada entrada e saída com saldo resultante, busca e filtro por tipo.
- **Exportação CSV e atalhos:** exportação UTF-8 com BOM compatível com Excel (`;`) e atalhos de teclado (`/` busca, `N` novo produto, `Esc` fecha painéis).
- **Modo Demonstração automático:** roda imediatamente sem configurar banco usando armazenamento local (`.data/estoque.json`); ao definir `DATABASE_URL` no `.env.local`, alterna automaticamente para **PostgreSQL (Neon)**.

## Stack técnica

| Camada | Tecnologia |
| --- | --- |
| Framework | Next.js 15 (App Router) + React 19 |
| Linguagem | TypeScript (`strict: true`) |
| Estilização | CSS nativo com variáveis de tema (claro/escuro), `Geist` / `Geist Mono` e `lucide-react` |
| ORM & Schema | Drizzle ORM + Drizzle Kit |
| Banco de Dados | PostgreSQL (Neon Serverless) com fallback local para demonstração |

## Como executar localmente

### Opção 1 — Rodar na hora (Modo Demonstração Local)

```bash
git clone https://github.com/Rafel057/controle-de-estoque.git
cd controle-de-estoque
npm install
npm run dev
```

Abra `http://localhost:3000`. O sistema inicia populado com produtos e movimentações de exemplo e exibe o indicador **Demo Local** no rodapé da barra lateral.

### Opção 2 — Conectar ao PostgreSQL no Neon

1. Crie um banco gratuito no [Neon](https://neon.tech) e copie a connection string.
2. Copie `.env.example` para `.env.local` e cole a URL em `DATABASE_URL`.
3. Aplique o schema e inicie o servidor:

```bash
npm install
npm run db:push
npm run dev
```

O indicador lateral alternará automaticamente para **Neon PostgreSQL**.

## Rotas da API

| Método | Rota | Descrição |
| --- | --- | --- |
| `GET` | `/api/produtos` | Lista produtos, resumo (`{ totalProdutos, itensEmEstoque, valorTotalCentavos, abaixoDoMinimo, ... }`), breakdown por categoria e movimentações recentes |
| `POST` | `/api/produtos` | Cadastra produto. Corpo: `{ nome, precoCentavos, quantidade?, estoqueMinimo?, categoria?, sku? }` |
| `PATCH` | `/api/produtos/[id]` | Atualiza nome, SKU, categoria, preço em centavos e estoque mínimo |
| `PATCH` | `/api/produtos/[id]/movimentar` | Registra entrada ou saída atômica e grava no histórico. Corpo: `{ "tipo": "entrada" \| "saida", "quantidade": 3, "observacao"?: "..." }` |
| `DELETE` | `/api/produtos/[id]` | Apaga o produto (e seu histórico em cascata) |
| `GET` | `/api/movimentacoes` | Lista histórico de entradas e saídas (`?limite=100`) |
| `POST` | `/api/demo/reset` | Restaura os dados de demonstração (apenas em Modo Demo Local) |

## Estrutura do projeto

```text
controle-de-estoque/
├── app/
│   ├── api/
│   │   ├── demo/reset/route.ts
│   │   ├── movimentacoes/route.ts
│   │   └── produtos/
│   │       ├── route.ts
│   │       └── [id]/
│   │           ├── route.ts
│   │           └── movimentar/route.ts
│   ├── globals.css
│   ├── icon.svg
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── AnalisePainel.tsx
│   ├── EstoqueDashboard.tsx
│   ├── MovimentacaoModal.tsx
│   └── ProdutoModal.tsx
├── db/
│   ├── index.ts
│   └── schema.ts
├── docs/
│   └── preview.png
└── lib/
    ├── estoque-store.ts
    ├── format.ts
    ├── http.ts
    └── types.ts
```

## Scripts

- `npm run dev` — servidor de desenvolvimento
- `npm run build` — build de produção
- `npm run start` — executa o build de produção
- `npm run typecheck` — verificação estrita TypeScript (`tsc --noEmit`)
- `npm run db:push` — aplica o schema Drizzle no Neon PostgreSQL
- `npm run db:studio` — abre o Drizzle Studio

## Autor

**Rafael Pereira Cardoso** — [github.com/Rafel057](https://github.com/Rafel057)
