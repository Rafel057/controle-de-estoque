export type TipoMovimento = "entrada" | "saida";
export type ModoPersistencia = "neon" | "demo";

export type ProdutoDTO = {
  id: number;
  nome: string;
  sku: string;
  categoria: string;
  precoCentavos: number;
  quantidade: number;
  estoqueMinimo: number;
  criadoEm: string;
};

export type MovimentacaoDTO = {
  id: number;
  produtoId: number;
  produtoNome: string;
  tipo: TipoMovimento;
  quantidade: number;
  saldoApos: number;
  observacao: string;
  criadoEm: string;
};

export type ResumoEstoque = {
  totalProdutos: number;
  itensEmEstoque: number;
  valorTotalCentavos: number;
  abaixoDoMinimo: number;
  esgotados: number;
  saudaveis: number;
  totalCategorias: number;
};

export type CategoriaResumo = {
  categoria: string;
  produtos: number;
  itens: number;
  valorCentavos: number;
  percentualValor: number;
};

export type EstoquePayload = {
  produtos: ProdutoDTO[];
  resumo: ResumoEstoque;
  categorias: CategoriaResumo[];
  movimentacoesRecentes: MovimentacaoDTO[];
  modo: ModoPersistencia;
};

export const CATEGORIAS_PADRAO = [
  "Eletrônicos",
  "Periféricos",
  "Escritório",
  "Papelaria",
  "Acessórios",
  "Geral",
] as const;
