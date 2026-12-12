import { and, asc, desc, eq, gte, sql } from "drizzle-orm";
import fs from "node:fs";
import path from "node:path";
import { getDb, isNeonConfigured } from "@/db";
import { movimentacoes, produtos } from "@/db/schema";
import { gerarSkuSugerido } from "@/lib/http";
import type {
  CategoriaResumo,
  EstoquePayload,
  ModoPersistencia,
  MovimentacaoDTO,
  ProdutoDTO,
  ResumoEstoque,
  TipoMovimento,
} from "@/lib/types";

type DemoState = {
  nextProdutoId: number;
  nextMovId: number;
  produtos: ProdutoDTO[];
  movimentacoes: MovimentacaoDTO[];
};

const DATA_DIR = path.join(process.cwd(), ".data");
const DATA_FILE = path.join(DATA_DIR, "estoque.json");

let memoriaFallback: DemoState | null = null;

function criarEstadoInicialDemo(): DemoState {
  const agora = Date.now();
  const h = (horasAtras: number) => new Date(agora - horasAtras * 3600 * 1000).toISOString();

  const listaProdutos: ProdutoDTO[] = [
    {
      id: 1,
      nome: "Teclado Mecânico Compacto 75%",
      sku: "PER-TEC-104",
      categoria: "Periféricos",
      precoCentavos: 34990,
      quantidade: 14,
      estoqueMinimo: 6,
      criadoEm: h(120),
    },
    {
      id: 2,
      nome: "Mouse Sem Fio Ergonômico Pro",
      sku: "PER-MOU-208",
      categoria: "Periféricos",
      precoCentavos: 18990,
      quantidade: 3,
      estoqueMinimo: 8,
      criadoEm: h(110),
    },
    {
      id: 3,
      nome: 'Monitor IPS 27" QHD 144Hz',
      sku: "ELE-MON-312",
      categoria: "Eletrônicos",
      precoCentavos: 169900,
      quantidade: 5,
      estoqueMinimo: 3,
      criadoEm: h(98),
    },
    {
      id: 4,
      nome: "Hub USB-C 7 em 1 HDMI 4K",
      sku: "ACE-HUB-415",
      categoria: "Acessórios",
      precoCentavos: 15900,
      quantidade: 0,
      estoqueMinimo: 5,
      criadoEm: h(86),
    },
    {
      id: 5,
      nome: "Caderno Inteligente Capa Dura A5",
      sku: "PAP-CAD-520",
      categoria: "Papelaria",
      precoCentavos: 6490,
      quantidade: 28,
      estoqueMinimo: 10,
      criadoEm: h(74),
    },
    {
      id: 6,
      nome: "Suporte Articulado para Monitor",
      sku: "ESC-SUP-601",
      categoria: "Escritório",
      precoCentavos: 22990,
      quantidade: 2,
      estoqueMinimo: 5,
      criadoEm: h(62),
    },
    {
      id: 7,
      nome: "Webcam Full HD 1080p com Microfone",
      sku: "ELE-WEB-719",
      categoria: "Eletrônicos",
      precoCentavos: 27900,
      quantidade: 9,
      estoqueMinimo: 4,
      criadoEm: h(48),
    },
    {
      id: 8,
      nome: "Kit Canetas Gel Ponta Fina 0.5mm (12un)",
      sku: "PAP-CAN-803",
      categoria: "Papelaria",
      precoCentavos: 3850,
      quantidade: 42,
      estoqueMinimo: 15,
      criadoEm: h(36),
    },
  ];

  const listaMovs: MovimentacaoDTO[] = [
    {
      id: 1,
      produtoId: 1,
      produtoNome: "Teclado Mecânico Compacto 75%",
      tipo: "entrada",
      quantidade: 10,
      saldoApos: 14,
      observacao: "Reposição lote fornecedor",
      criadoEm: h(18),
    },
    {
      id: 2,
      produtoId: 2,
      produtoNome: "Mouse Sem Fio Ergonômico Pro",
      tipo: "saida",
      quantidade: 5,
      saldoApos: 3,
      observacao: "Pedido corporativo #1042",
      criadoEm: h(12),
    },
    {
      id: 3,
      produtoId: 4,
      produtoNome: "Hub USB-C 7 em 1 HDMI 4K",
      tipo: "saida",
      quantidade: 4,
      saldoApos: 0,
      observacao: "Últimas unidades vendidas no balcão",
      criadoEm: h(7),
    },
    {
      id: 4,
      produtoId: 5,
      produtoNome: "Caderno Inteligente Capa Dura A5",
      tipo: "entrada",
      quantidade: 15,
      saldoApos: 28,
      observacao: "Compra mensal papelaria",
      criadoEm: h(4),
    },
    {
      id: 5,
      produtoId: 6,
      produtoNome: "Suporte Articulado para Monitor",
      tipo: "saida",
      quantidade: 3,
      saldoApos: 2,
      observacao: "Entrega equipe de design",
      criadoEm: h(1.5),
    },
  ];

  return {
    nextProdutoId: 9,
    nextMovId: 6,
    produtos: listaProdutos,
    movimentacoes: listaMovs,
  };
}

function lerEstadoDemo(): DemoState {
  if (memoriaFallback) return memoriaFallback;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const bruto = fs.readFileSync(DATA_FILE, "utf-8");
      const parsed = JSON.parse(bruto) as DemoState;
      if (Array.isArray(parsed.produtos) && Array.isArray(parsed.movimentacoes)) {
        return parsed;
      }
    }
  } catch {
    // Segue para inicializar dados de demonstração
  }

  const inicial = criarEstadoInicialDemo();
  salvarEstadoDemo(inicial);
  return inicial;
}

function salvarEstadoDemo(estado: DemoState): void {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(DATA_FILE, JSON.stringify(estado, null, 2), "utf-8");
    memoriaFallback = null;
  } catch {
    // Em ambientes somente leitura (ex: serverless), mantém em memória
    memoriaFallback = estado;
  }
}

function resumir(lista: ProdutoDTO[]): { resumo: ResumoEstoque; categorias: CategoriaResumo[] } {
  const totalProdutos = lista.length;
  const itensEmEstoque = lista.reduce((soma, p) => soma + p.quantidade, 0);
  const valorTotalCentavos = lista.reduce((soma, p) => soma + p.precoCentavos * p.quantidade, 0);
  const esgotados = lista.filter((p) => p.quantidade === 0).length;
  const abaixoDoMinimo = lista.filter((p) => p.quantidade < p.estoqueMinimo).length;
  const saudaveis = lista.filter((p) => p.quantidade >= p.estoqueMinimo && p.quantidade > 0).length;

  const mapaCategorias = new Map<string, { produtos: number; itens: number; valorCentavos: number }>();
  for (const p of lista) {
    const cat = p.categoria.trim() || "Geral";
    const atual = mapaCategorias.get(cat) ?? { produtos: 0, itens: 0, valorCentavos: 0 };
    atual.produtos += 1;
    atual.itens += p.quantidade;
    atual.valorCentavos += p.precoCentavos * p.quantidade;
    mapaCategorias.set(cat, atual);
  }

  const categorias: CategoriaResumo[] = Array.from(mapaCategorias.entries())
    .map(([categoria, dados]) => ({
      categoria,
      produtos: dados.produtos,
      itens: dados.itens,
      valorCentavos: dados.valorCentavos,
      percentualValor:
        valorTotalCentavos > 0 ? Math.round((dados.valorCentavos / valorTotalCentavos) * 1000) / 10 : 0,
    }))
    .sort((a, b) => b.valorCentavos - a.valorCentavos);

  return {
    resumo: {
      totalProdutos,
      itensEmEstoque,
      valorTotalCentavos,
      abaixoDoMinimo,
      esgotados,
      saudaveis,
      totalCategorias: categorias.length,
    },
    categorias,
  };
}

function serializarProduto(row: typeof produtos.$inferSelect): ProdutoDTO {
  return {
    id: row.id,
    nome: row.nome,
    sku: row.sku,
    categoria: row.categoria,
    precoCentavos: row.precoCentavos,
    quantidade: row.quantidade,
    estoqueMinimo: row.estoqueMinimo,
    criadoEm: row.criadoEm instanceof Date ? row.criadoEm.toISOString() : String(row.criadoEm),
  };
}

function serializarMovimentacao(row: typeof movimentacoes.$inferSelect): MovimentacaoDTO {
  return {
    id: row.id,
    produtoId: row.produtoId,
    produtoNome: row.produtoNome,
    tipo: row.tipo === "saida" ? "saida" : "entrada",
    quantidade: row.quantidade,
    saldoApos: row.saldoApos,
    observacao: row.observacao,
    criadoEm: row.criadoEm instanceof Date ? row.criadoEm.toISOString() : String(row.criadoEm),
  };
}

export function obterModoPersistencia(): ModoPersistencia {
  return isNeonConfigured() ? "neon" : "demo";
}

export async function listarEstoque(): Promise<EstoquePayload> {
  if (isNeonConfigured()) {
    const db = getDb();
    const [listaDb, movsDb] = await Promise.all([
      db.select().from(produtos).orderBy(asc(produtos.nome)),
      db.select().from(movimentacoes).orderBy(desc(movimentacoes.criadoEm)).limit(15),
    ]);

    const lista = listaDb.map(serializarProduto);
    const { resumo, categorias } = resumir(lista);
    return {
      produtos: lista,
      resumo,
      categorias,
      movimentacoesRecentes: movsDb.map(serializarMovimentacao),
      modo: "neon",
    };
  }

  const estado = lerEstadoDemo();
  const ordenados = [...estado.produtos].sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));
  const movsRecentes = [...estado.movimentacoes]
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
    .slice(0, 15);
  const { resumo, categorias } = resumir(ordenados);

  return {
    produtos: ordenados,
    resumo,
    categorias,
    movimentacoesRecentes: movsRecentes,
    modo: "demo",
  };
}

export type CriarProdutoInput = {
  nome: string;
  sku?: string;
  categoria?: string;
  precoCentavos: number;
  quantidade: number;
  estoqueMinimo: number;
};

export async function criarProduto(input: CriarProdutoInput): Promise<ProdutoDTO> {
  const nome = input.nome.trim();
  const categoria = input.categoria?.trim() || "Geral";
  const sku = input.sku?.trim().toUpperCase() || gerarSkuSugerido(nome, categoria);

  if (isNeonConfigured()) {
    const db = getDb();
    const [criado] = await db
      .insert(produtos)
      .values({
        nome,
        sku,
        categoria,
        precoCentavos: input.precoCentavos,
        quantidade: input.quantidade,
        estoqueMinimo: input.estoqueMinimo,
      })
      .returning();

    if (input.quantidade > 0) {
      await db.insert(movimentacoes).values({
        produtoId: criado.id,
        produtoNome: criado.nome,
        tipo: "entrada",
        quantidade: input.quantidade,
        saldoApos: criado.quantidade,
        observacao: "Estoque inicial no cadastro",
      });
    }

    return serializarProduto(criado);
  }

  const estado = lerEstadoDemo();
  const agora = new Date().toISOString();
  const novo: ProdutoDTO = {
    id: estado.nextProdutoId++,
    nome,
    sku,
    categoria,
    precoCentavos: input.precoCentavos,
    quantidade: input.quantidade,
    estoqueMinimo: input.estoqueMinimo,
    criadoEm: agora,
  };
  estado.produtos.push(novo);

  if (input.quantidade > 0) {
    estado.movimentacoes.unshift({
      id: estado.nextMovId++,
      produtoId: novo.id,
      produtoNome: novo.nome,
      tipo: "entrada",
      quantidade: input.quantidade,
      saldoApos: novo.quantidade,
      observacao: "Estoque inicial no cadastro",
      criadoEm: agora,
    });
  }

  salvarEstadoDemo(estado);
  return novo;
}

export type AtualizarProdutoInput = {
  nome: string;
  sku: string;
  categoria: string;
  precoCentavos: number;
  estoqueMinimo: number;
};

export async function atualizarProduto(id: number, input: AtualizarProdutoInput): Promise<ProdutoDTO | null> {
  const nome = input.nome.trim();
  const categoria = input.categoria.trim() || "Geral";
  const sku = input.sku.trim().toUpperCase() || gerarSkuSugerido(nome, categoria);

  if (isNeonConfigured()) {
    const [atualizado] = await getDb()
      .update(produtos)
      .set({
        nome,
        sku,
        categoria,
        precoCentavos: input.precoCentavos,
        estoqueMinimo: input.estoqueMinimo,
      })
      .where(eq(produtos.id, id))
      .returning();

    return atualizado ? serializarProduto(atualizado) : null;
  }

  const estado = lerEstadoDemo();
  const alvo = estado.produtos.find((p) => p.id === id);
  if (!alvo) return null;

  alvo.nome = nome;
  alvo.sku = sku;
  alvo.categoria = categoria;
  alvo.precoCentavos = input.precoCentavos;
  alvo.estoqueMinimo = input.estoqueMinimo;

  salvarEstadoDemo(estado);
  return alvo;
}

export type ResultadoMovimento =
  | { ok: true; produto: ProdutoDTO }
  | { ok: false; motivo: "nao_encontrado" | "estoque_insuficiente" };

export async function movimentarProduto(
  id: number,
  tipo: TipoMovimento,
  quantidade: number,
  observacao = ""
): Promise<ResultadoMovimento> {
  const obsLimpa = observacao.trim().slice(0, 140);

  if (isNeonConfigured()) {
    const db = getDb();

    // UPDATE atômico: a saída só acontece se houver estoque suficiente,
    // evitando condição de corrida entre requisições simultâneas.
    const [atualizado] = await db
      .update(produtos)
      .set({
        quantidade:
          tipo === "entrada"
            ? sql`${produtos.quantidade} + ${quantidade}`
            : sql`${produtos.quantidade} - ${quantidade}`,
      })
      .where(
        tipo === "saida"
          ? and(eq(produtos.id, id), gte(produtos.quantidade, quantidade))
          : eq(produtos.id, id)
      )
      .returning();

    if (atualizado) {
      await db.insert(movimentacoes).values({
        produtoId: atualizado.id,
        produtoNome: atualizado.nome,
        tipo,
        quantidade,
        saldoApos: atualizado.quantidade,
        observacao: obsLimpa || (tipo === "entrada" ? "Entrada manual" : "Saída manual"),
      });
      return { ok: true, produto: serializarProduto(atualizado) };
    }

    const [existe] = await db.select({ id: produtos.id }).from(produtos).where(eq(produtos.id, id));
    if (!existe) return { ok: false, motivo: "nao_encontrado" };
    return { ok: false, motivo: "estoque_insuficiente" };
  }

  const estado = lerEstadoDemo();
  const alvo = estado.produtos.find((p) => p.id === id);
  if (!alvo) return { ok: false, motivo: "nao_encontrado" };
  if (tipo === "saida" && alvo.quantidade < quantidade) {
    return { ok: false, motivo: "estoque_insuficiente" };
  }

  alvo.quantidade = tipo === "entrada" ? alvo.quantidade + quantidade : alvo.quantidade - quantidade;
  estado.movimentacoes.unshift({
    id: estado.nextMovId++,
    produtoId: alvo.id,
    produtoNome: alvo.nome,
    tipo,
    quantidade,
    saldoApos: alvo.quantidade,
    observacao: obsLimpa || (tipo === "entrada" ? "Entrada manual" : "Saída manual"),
    criadoEm: new Date().toISOString(),
  });

  if (estado.movimentacoes.length > 200) {
    estado.movimentacoes = estado.movimentacoes.slice(0, 200);
  }

  salvarEstadoDemo(estado);
  return { ok: true, produto: alvo };
}

export async function apagarProduto(id: number): Promise<boolean> {
  if (isNeonConfigured()) {
    const [apagado] = await getDb().delete(produtos).where(eq(produtos.id, id)).returning();
    return Boolean(apagado);
  }

  const estado = lerEstadoDemo();
  const indice = estado.produtos.findIndex((p) => p.id === id);
  if (indice === -1) return false;

  estado.produtos.splice(indice, 1);
  estado.movimentacoes = estado.movimentacoes.filter((m) => m.produtoId !== id);
  salvarEstadoDemo(estado);
  return true;
}

export async function listarMovimentacoes(limite = 60): Promise<MovimentacaoDTO[]> {
  const lim = Math.min(Math.max(limite, 1), 200);

  if (isNeonConfigured()) {
    const rows = await getDb()
      .select()
      .from(movimentacoes)
      .orderBy(desc(movimentacoes.criadoEm))
      .limit(lim);
    return rows.map(serializarMovimentacao);
  }

  const estado = lerEstadoDemo();
  return [...estado.movimentacoes]
    .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
    .slice(0, lim);
}

export function resetarDemonstracao(): boolean {
  if (isNeonConfigured()) return false;
  const inicial = criarEstadoInicialDemo();
  salvarEstadoDemo(inicial);
  return true;
}
