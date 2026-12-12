import type {
  CategoriaResumo,
  EstoquePayload,
  MovimentacaoDTO,
  ProdutoDTO,
  ResumoEstoque,
  TipoMovimento,
} from "@/lib/types";

function gerarSkuSugerido(nome: string, categoria: string): string {
  const prefixoCat =
    (categoria || "PRD")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]/g, "")
      .slice(0, 3)
      .toUpperCase() || "PRD";
  const prefixoNome =
    (nome || "ITEM")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]/g, "")
      .slice(0, 3)
      .toUpperCase() || "ITM";
  return `${prefixoCat}-${prefixoNome}-${Math.floor(100 + Math.random() * 900)}`;
}

type ClientDemoState = {
  nextProdutoId: number;
  nextMovId: number;
  produtos: ProdutoDTO[];
  movimentacoes: MovimentacaoDTO[];
};

const STORAGE_KEY = "controle-de-estoque-demo-v1";

function criarEstadoInicial(): ClientDemoState {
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

let memoria: ClientDemoState | null = null;

function lerEstado(): ClientDemoState {
  if (typeof window === "undefined") return criarEstadoInicial();
  try {
    const salvo = localStorage.getItem(STORAGE_KEY);
    if (salvo) {
      const parsed = JSON.parse(salvo) as ClientDemoState;
      if (Array.isArray(parsed.produtos) && Array.isArray(parsed.movimentacoes)) {
        return parsed;
      }
    }
  } catch {
    if (memoria) return memoria;
  }

  const inicial = criarEstadoInicial();
  salvarEstado(inicial);
  return inicial;
}

function salvarEstado(estado: ClientDemoState): void {
  memoria = estado;
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(estado));
  } catch {
    /* modo privado sem storage */
  }
}

function resumir(lista: ProdutoDTO[]): { resumo: ResumoEstoque; categorias: CategoriaResumo[] } {
  const totalProdutos = lista.length;
  const itensEmEstoque = lista.reduce((soma, p) => soma + p.quantidade, 0);
  const valorTotalCentavos = lista.reduce((soma, p) => soma + p.precoCentavos * p.quantidade, 0);
  const esgotados = lista.filter((p) => p.quantidade === 0).length;
  const abaixoDoMinimo = lista.filter((p) => p.quantidade < p.estoqueMinimo).length;
  const saudaveis = lista.filter((p) => p.quantidade >= p.estoqueMinimo && p.quantidade > 0).length;

  const mapa = new Map<string, { produtos: number; itens: number; valorCentavos: number }>();
  for (const p of lista) {
    const cat = p.categoria.trim() || "Geral";
    const atual = mapa.get(cat) ?? { produtos: 0, itens: 0, valorCentavos: 0 };
    atual.produtos += 1;
    atual.itens += p.quantidade;
    atual.valorCentavos += p.precoCentavos * p.quantidade;
    mapa.set(cat, atual);
  }

  const categorias: CategoriaResumo[] = Array.from(mapa.entries())
    .map(([categoria, d]) => ({
      categoria,
      produtos: d.produtos,
      itens: d.itens,
      valorCentavos: d.valorCentavos,
      percentualValor:
        valorTotalCentavos > 0 ? Math.round((d.valorCentavos / valorTotalCentavos) * 1000) / 10 : 0,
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

export function clientListarEstoque(): EstoquePayload {
  const estado = lerEstado();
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

export function clientListarMovimentacoes(): MovimentacaoDTO[] {
  const estado = lerEstado();
  return [...estado.movimentacoes].sort((a, b) => b.criadoEm.localeCompare(a.criadoEm));
}

export function clientCriarProduto(dados: {
  nome: string;
  sku: string;
  categoria: string;
  precoCentavos: number;
  quantidade: number;
  estoqueMinimo: number;
}): void {
  const estado = lerEstado();
  const nome = dados.nome.trim();
  const categoria = dados.categoria.trim() || "Geral";
  const sku = dados.sku.trim().toUpperCase() || gerarSkuSugerido(nome, categoria);
  const agora = new Date().toISOString();

  const novo: ProdutoDTO = {
    id: estado.nextProdutoId++,
    nome,
    sku,
    categoria,
    precoCentavos: dados.precoCentavos,
    quantidade: dados.quantidade,
    estoqueMinimo: dados.estoqueMinimo,
    criadoEm: agora,
  };
  estado.produtos.push(novo);

  if (dados.quantidade > 0) {
    estado.movimentacoes.unshift({
      id: estado.nextMovId++,
      produtoId: novo.id,
      produtoNome: novo.nome,
      tipo: "entrada",
      quantidade: dados.quantidade,
      saldoApos: novo.quantidade,
      observacao: "Estoque inicial no cadastro",
      criadoEm: agora,
    });
  }
  salvarEstado(estado);
}

export function clientAtualizarProduto(
  id: number,
  dados: {
    nome: string;
    sku: string;
    categoria: string;
    precoCentavos: number;
    estoqueMinimo: number;
  }
): string | null {
  const estado = lerEstado();
  const alvo = estado.produtos.find((p) => p.id === id);
  if (!alvo) return "Produto não encontrado.";
  alvo.nome = dados.nome.trim();
  alvo.categoria = dados.categoria.trim() || "Geral";
  alvo.sku = dados.sku.trim().toUpperCase() || gerarSkuSugerido(alvo.nome, alvo.categoria);
  alvo.precoCentavos = dados.precoCentavos;
  alvo.estoqueMinimo = dados.estoqueMinimo;
  salvarEstado(estado);
  return null;
}

export function clientMovimentarProduto(
  id: number,
  tipo: TipoMovimento,
  quantidade: number,
  observacao = ""
): string | null {
  const estado = lerEstado();
  const alvo = estado.produtos.find((p) => p.id === id);
  if (!alvo) return "Produto não encontrado.";
  if (tipo === "saida" && alvo.quantidade < quantidade) return "Estoque insuficiente.";

  alvo.quantidade = tipo === "entrada" ? alvo.quantidade + quantidade : alvo.quantidade - quantidade;
  estado.movimentacoes.unshift({
    id: estado.nextMovId++,
    produtoId: alvo.id,
    produtoNome: alvo.nome,
    tipo,
    quantidade,
    saldoApos: alvo.quantidade,
    observacao: observacao.trim().slice(0, 140) || (tipo === "entrada" ? "Entrada manual" : "Saída manual"),
    criadoEm: new Date().toISOString(),
  });
  salvarEstado(estado);
  return null;
}

export function clientApagarProduto(id: number): string | null {
  const estado = lerEstado();
  const idx = estado.produtos.findIndex((p) => p.id === id);
  if (idx === -1) return "Produto não encontrado.";
  estado.produtos.splice(idx, 1);
  estado.movimentacoes = estado.movimentacoes.filter((m) => m.produtoId !== id);
  salvarEstado(estado);
  return null;
}

export function clientResetarDemo(): void {
  salvarEstado(criarEstadoInicial());
}
