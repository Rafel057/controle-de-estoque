import { sql } from "drizzle-orm";
import { check, integer, pgTable, serial, timestamp, varchar } from "drizzle-orm/pg-core";

export const produtos = pgTable(
  "produtos",
  {
    id: serial("id").primaryKey(),
    nome: varchar("nome", { length: 80 }).notNull(),
    sku: varchar("sku", { length: 32 }).notNull().default(""),
    categoria: varchar("categoria", { length: 40 }).notNull().default("Geral"),
    // preço em centavos para evitar erros de ponto flutuante
    precoCentavos: integer("preco_centavos").notNull(),
    quantidade: integer("quantidade").notNull().default(0),
    estoqueMinimo: integer("estoque_minimo").notNull().default(5),
    criadoEm: timestamp("criado_em").notNull().defaultNow(),
  },
  (t) => [
    check("preco_maior_que_zero", sql`${t.precoCentavos} > 0`),
    check("quantidade_nao_negativa", sql`${t.quantidade} >= 0`),
    check("estoque_minimo_nao_negativo", sql`${t.estoqueMinimo} >= 0`),
  ]
);

export const movimentacoes = pgTable(
  "movimentacoes",
  {
    id: serial("id").primaryKey(),
    produtoId: integer("produto_id")
      .notNull()
      .references(() => produtos.id, { onDelete: "cascade" }),
    produtoNome: varchar("produto_nome", { length: 80 }).notNull(),
    tipo: varchar("tipo", { length: 16 }).notNull(),
    quantidade: integer("quantidade").notNull(),
    saldoApos: integer("saldo_apos").notNull(),
    observacao: varchar("observacao", { length: 140 }).notNull().default(""),
    criadoEm: timestamp("criado_em").notNull().defaultNow(),
  },
  (t) => [
    check("movimento_quantidade_positiva", sql`${t.quantidade} > 0`),
    check("movimento_saldo_nao_negativo", sql`${t.saldoApos} >= 0`),
  ]
);

export type Produto = typeof produtos.$inferSelect;
export type Movimentacao = typeof movimentacoes.$inferSelect;
