"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowUpDown,
  Box,
  Check,
  Download,
  ExternalLink,
  History,
  Menu,
  Moon,
  Package,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { AnalisePainel } from "@/components/AnalisePainel";
import { MovimentacaoModal } from "@/components/MovimentacaoModal";
import { ProdutoModal, type ProdutoFormPayload } from "@/components/ProdutoModal";
import {
  clientApagarProduto,
  clientAtualizarProduto,
  clientCriarProduto,
  clientListarEstoque,
  clientListarMovimentacoes,
  clientMovimentarProduto,
  clientResetarDemo,
} from "@/lib/client-demo-store";
import { brl, dataHoraCompleta } from "@/lib/format";
import type {
  CategoriaResumo,
  ModoPersistencia,
  MovimentacaoDTO,
  ProdutoDTO,
  ResumoEstoque,
  TipoMovimento,
} from "@/lib/types";

type SecaoAtiva = "produtos" | "reposicao" | "historico";
type FiltroStatus = "todos" | "baixo" | "esgotado" | "saudavel";
type Ordenacao = "nome" | "menor_estoque" | "maior_valor" | "maior_preco" | "recentes";
type FiltroMov = "todas" | "entrada" | "saida";
type Tema = "claro" | "escuro";

const IS_STATIC_DEMO = process.env.NEXT_PUBLIC_STATIC_DEMO === "true";
const REPO_URL = "https://github.com/Rafel057/controle-de-estoque";

const resumoInicial: ResumoEstoque = {
  totalProdutos: 0,
  itensEmEstoque: 0,
  valorTotalCentavos: 0,
  abaixoDoMinimo: 0,
  esgotados: 0,
  saudaveis: 0,
  totalCategorias: 0,
};

function iniciais(nome: string): string {
  const partes = nome.trim().split(/\s+/).filter(Boolean);
  if (partes.length === 0) return "PR";
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase();
  return (partes[0][0] + partes[1][0]).toUpperCase();
}

export function EstoqueDashboard() {
  const [produtos, setProdutos] = useState<ProdutoDTO[]>([]);
  const [resumo, setResumo] = useState<ResumoEstoque>(resumoInicial);
  const [categorias, setCategorias] = useState<CategoriaResumo[]>([]);
  const [movRecentes, setMovRecentes] = useState<MovimentacaoDTO[]>([]);
  const [historico, setHistorico] = useState<MovimentacaoDTO[]>([]);
  const [modo, setModo] = useState<ModoPersistencia>("demo");

  const [carregando, setCarregando] = useState(true);
  const [carregandoHist, setCarregandoHist] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  const [toast, setToast] = useState("");

  const [secao, setSecao] = useState<SecaoAtiva>("produtos");
  const [menuAberto, setMenuAberto] = useState(false);

  const [busca, setBusca] = useState("");
  const [filtroStatus, setFiltroStatus] = useState<FiltroStatus>("todos");
  const [filtroCategoria, setFiltroCategoria] = useState<string>("todas");
  const [ordenacao, setOrdenacao] = useState<Ordenacao>("nome");

  const [filtroMov, setFiltroMov] = useState<FiltroMov>("todas");
  const [buscaMov, setBuscaMov] = useState("");

  const [drawerProdutoAberto, setDrawerProdutoAberto] = useState(false);
  const [produtoEdicao, setProdutoEdicao] = useState<ProdutoDTO | null>(null);
  const [produtoMov, setProdutoMov] = useState<ProdutoDTO | null>(null);
  const [confirmandoDelete, setConfirmandoDelete] = useState<number | null>(null);
  const [linhaDestaque, setLinhaDestaque] = useState<number | null>(null);

  const [tema, setTema] = useState<Tema>("claro");

  const buscaRef = useRef<HTMLInputElement | null>(null);
  const timerToast = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerDestaque = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const atual = document.documentElement.dataset.tema;
    if (atual === "escuro" || atual === "claro") setTema(atual);
  }, []);

  function alternarTema() {
    const proximo: Tema = tema === "escuro" ? "claro" : "escuro";
    setTema(proximo);
    document.documentElement.dataset.tema = proximo;
    try {
      localStorage.setItem("tema-estoque-v3", proximo);
    } catch {
      /* ignora */
    }
  }

  const mostrarToast = useCallback((msg: string) => {
    setToast(msg);
    if (timerToast.current) clearTimeout(timerToast.current);
    timerToast.current = setTimeout(() => setToast(""), 2800);
  }, []);

  const piscarLinha = useCallback((id: number) => {
    setLinhaDestaque(id);
    if (timerDestaque.current) clearTimeout(timerDestaque.current);
    timerDestaque.current = setTimeout(() => setLinhaDestaque(null), 850);
  }, []);

  const carregarEstoque = useCallback(async () => {
    if (IS_STATIC_DEMO) {
      const d = clientListarEstoque();
      setProdutos(d.produtos);
      setResumo(d.resumo);
      setCategorias(d.categorias);
      setMovRecentes(d.movimentacoesRecentes);
      setModo("demo");
      setCarregando(false);
      return;
    }
    try {
      const r = await fetch("/api/produtos", { cache: "no-store" });
      const d = await r.json();
      if (!r.ok) throw new Error(d.erro ?? "Erro ao carregar os produtos.");
      setProdutos(d.produtos ?? []);
      setResumo(d.resumo ?? resumoInicial);
      setCategorias(d.categorias ?? []);
      setMovRecentes(d.movimentacoesRecentes ?? []);
      if (d.modo === "neon" || d.modo === "demo") setModo(d.modo);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Erro ao carregar os produtos.");
    } finally {
      setCarregando(false);
    }
  }, []);

  const carregarHistorico = useCallback(async () => {
    if (IS_STATIC_DEMO) {
      setHistorico(clientListarMovimentacoes());
      setCarregandoHist(false);
      return;
    }
    setCarregandoHist(true);
    try {
      const r = await fetch("/api/movimentacoes?limite=100", { cache: "no-store" });
      const d = await r.json();
      if (r.ok && Array.isArray(d.movimentacoes)) setHistorico(d.movimentacoes);
    } catch {
      /* ignora */
    } finally {
      setCarregandoHist(false);
    }
  }, []);

  useEffect(() => {
    carregarEstoque();
  }, [carregarEstoque]);

  useEffect(() => {
    if (secao === "historico") carregarHistorico();
  }, [secao, carregarHistorico]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setDrawerProdutoAberto(false);
        setProdutoMov(null);
        setConfirmandoDelete(null);
        setMenuAberto(false);
        return;
      }
      const tag = (e.target as HTMLElement | null)?.tagName;
      const editando = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if (editando || drawerProdutoAberto || produtoMov) return;

      if (e.key === "/") {
        e.preventDefault();
        setSecao("produtos");
        setTimeout(() => buscaRef.current?.focus(), 0);
      } else if (e.key.toLowerCase() === "n" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setProdutoEdicao(null);
        setDrawerProdutoAberto(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerProdutoAberto, produtoMov]);

  async function requisitar(url: string, init: RequestInit): Promise<boolean> {
    try {
      const r = await fetch(url, init);
      const d = await r.json();
      if (!r.ok) {
        setErro(d.erro ?? "Ocorreu um erro na operação.");
        return false;
      }
      setErro("");
      await carregarEstoque();
      if (secao === "historico") await carregarHistorico();
      return true;
    } catch {
      setErro("Não foi possível comunicar com o servidor.");
      return false;
    }
  }

  async function salvarProduto(dados: ProdutoFormPayload, idEdicao?: number): Promise<boolean> {
    if (IS_STATIC_DEMO) {
      if (idEdicao) {
        const msgErro = clientAtualizarProduto(idEdicao, dados);
        if (msgErro) {
          setErro(msgErro);
          return false;
        }
        piscarLinha(idEdicao);
      } else {
        clientCriarProduto(dados);
      }
      setErro("");
      await carregarEstoque();
      if (secao === "historico") await carregarHistorico();
      mostrarToast(idEdicao ? `"${dados.nome}" atualizado` : `"${dados.nome}" cadastrado`);
      return true;
    }

    setSalvando(true);
    const ok = idEdicao
      ? await requisitar(`/api/produtos/${idEdicao}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            nome: dados.nome,
            sku: dados.sku,
            categoria: dados.categoria,
            precoCentavos: dados.precoCentavos,
            estoqueMinimo: dados.estoqueMinimo,
          }),
        })
      : await requisitar("/api/produtos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(dados),
        });

    setSalvando(false);
    if (ok) {
      if (idEdicao) piscarLinha(idEdicao);
      mostrarToast(idEdicao ? `"${dados.nome}" atualizado` : `"${dados.nome}" cadastrado`);
    }
    return ok;
  }

  async function movimentar(
    p: ProdutoDTO,
    tipo: TipoMovimento,
    quantidade: number,
    observacao = ""
  ): Promise<boolean> {
    if (IS_STATIC_DEMO) {
      const msgErro = clientMovimentarProduto(p.id, tipo, quantidade, observacao);
      if (msgErro) {
        setErro(msgErro);
        return false;
      }
      setErro("");
      await carregarEstoque();
      if (secao === "historico") await carregarHistorico();
      piscarLinha(p.id);
      mostrarToast(
        tipo === "entrada"
          ? `+${quantidade} un. adicionadas em ${p.nome}`
          : `−${quantidade} un. retiradas de ${p.nome}`
      );
      return true;
    }

    setSalvando(true);
    const ok = await requisitar(`/api/produtos/${p.id}/movimentar`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tipo, quantidade, observacao }),
    });
    setSalvando(false);
    if (ok) {
      piscarLinha(p.id);
      mostrarToast(
        tipo === "entrada"
          ? `+${quantidade} un. adicionadas em ${p.nome}`
          : `−${quantidade} un. retiradas de ${p.nome}`
      );
    }
    return ok;
  }

  async function apagar(p: ProdutoDTO) {
    setConfirmandoDelete(null);
    if (IS_STATIC_DEMO) {
      const msgErro = clientApagarProduto(p.id);
      if (msgErro) {
        setErro(msgErro);
        return;
      }
      setErro("");
      await carregarEstoque();
      if (secao === "historico") await carregarHistorico();
      mostrarToast(`"${p.nome}" removido`);
      return;
    }
    const ok = await requisitar(`/api/produtos/${p.id}`, { method: "DELETE" });
    if (ok) mostrarToast(`"${p.nome}" removido`);
  }

  async function resetarDemo() {
    if (IS_STATIC_DEMO) {
      clientResetarDemo();
      await carregarEstoque();
      if (secao === "historico") await carregarHistorico();
      setBusca("");
      setFiltroStatus("todos");
      setFiltroCategoria("todas");
      mostrarToast("Dados de demonstração restaurados");
      return;
    }
    const ok = await requisitar("/api/demo/reset", { method: "POST" });
    if (ok) {
      setBusca("");
      setFiltroStatus("todos");
      setFiltroCategoria("todas");
      mostrarToast("Dados de demonstração restaurados");
    }
  }

  function exportarCsv() {
    if (produtos.length === 0) {
      mostrarToast("Nenhum produto para exportar");
      return;
    }
    const cabecalho = [
      "ID",
      "SKU",
      "Nome",
      "Categoria",
      "Preco Unitario (R$)",
      "Quantidade",
      "Estoque Minimo",
      "Valor Total (R$)",
      "Status",
    ];
    const linhas = produtos.map((p) => {
      const status =
        p.quantidade === 0 ? "Esgotado" : p.quantidade < p.estoqueMinimo ? "Baixo" : "Normal";
      return [
        p.id,
        p.sku,
        `"${p.nome.replace(/"/g, '""')}"`,
        `"${p.categoria.replace(/"/g, '""')}"`,
        (p.precoCentavos / 100).toFixed(2).replace(".", ","),
        p.quantidade,
        p.estoqueMinimo,
        ((p.precoCentavos * p.quantidade) / 100).toFixed(2).replace(".", ","),
        status,
      ].join(";");
    });

    const conteudo = "\uFEFF" + [cabecalho.join(";"), ...linhas].join("\n");
    const blob = new Blob([conteudo], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `controle-de-estoque-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    mostrarToast(`Planilha CSV exportada (${produtos.length} itens)`);
  }

  const categoriasDisponiveis = useMemo(() => {
    return Array.from(new Set(produtos.map((p) => p.categoria || "Geral"))).sort((a, b) =>
      a.localeCompare(b, "pt-BR")
    );
  }, [produtos]);

  const produtosFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    const filtrados = produtos.filter((p) => {
      const bateTexto =
        !termo ||
        p.nome.toLowerCase().includes(termo) ||
        p.sku.toLowerCase().includes(termo) ||
        p.categoria.toLowerCase().includes(termo);
      const bateCat = filtroCategoria === "todas" || p.categoria === filtroCategoria;
      const bateStatus =
        filtroStatus === "todos"
          ? true
          : filtroStatus === "esgotado"
            ? p.quantidade === 0
            : filtroStatus === "baixo"
              ? p.quantidade < p.estoqueMinimo
              : p.quantidade >= p.estoqueMinimo && p.quantidade > 0;
      return bateTexto && bateCat && bateStatus;
    });

    return [...filtrados].sort((a, b) => {
      switch (ordenacao) {
        case "menor_estoque":
          return a.quantidade - b.quantidade || a.nome.localeCompare(b.nome, "pt-BR");
        case "maior_valor":
          return b.precoCentavos * b.quantidade - a.precoCentavos * a.quantidade;
        case "maior_preco":
          return b.precoCentavos - a.precoCentavos;
        case "recentes":
          return b.criadoEm.localeCompare(a.criadoEm);
        case "nome":
        default:
          return a.nome.localeCompare(b.nome, "pt-BR");
      }
    });
  }, [produtos, busca, filtroCategoria, filtroStatus, ordenacao]);

  const itensReposicao = useMemo(() => {
    return [...produtos]
      .filter((p) => p.quantidade < p.estoqueMinimo)
      .sort((a, b) => a.quantidade - b.quantidade);
  }, [produtos]);

  const movimentacoesFiltradas = useMemo(() => {
    const base = historico.length > 0 || secao === "historico" ? historico : movRecentes;
    const termo = buscaMov.trim().toLowerCase();
    return base.filter((m) => {
      const bateTipo = filtroMov === "todas" || m.tipo === filtroMov;
      const bateTermo =
        !termo ||
        m.produtoNome.toLowerCase().includes(termo) ||
        m.observacao.toLowerCase().includes(termo);
      return bateTipo && bateTermo;
    });
  }, [historico, movRecentes, secao, filtroMov, buscaMov]);

  const ticketMedio =
    resumo.itensEmEstoque > 0 ? Math.round(resumo.valorTotalCentavos / resumo.itensEmEstoque) : 0;

  function irPara(destino: SecaoAtiva) {
    setSecao(destino);
    setMenuAberto(false);
  }

  const tituloPagina =
    secao === "produtos"
      ? "Produtos"
      : secao === "reposicao"
        ? "Lista de reposição"
        : "Histórico de movimentações";

  const subtituloPagina =
    secao === "produtos"
      ? "Controle de preços, quantidades e entradas/saídas"
      : secao === "reposicao"
        ? "Itens abaixo do estoque mínimo com reposição em um clique"
        : "Registro cronológico de entradas e saídas de estoque";

  return (
    <div className="app-shell">
      {/* Barra lateral de navegação */}
      <aside className={`sidebar ${menuAberto ? "open" : ""}`} aria-label="Navegação principal">
        <div className="sidebar-brand">
          <div className="brand-icon" aria-hidden="true">
            <Box size={16} />
          </div>
          <div>
            <div className="brand-name">Estoque</div>
            <div className="brand-sub">Projeto C · Inventário</div>
          </div>
        </div>

        <nav className="sidebar-group">
          <span className="sidebar-label">Menu</span>
          <button
            type="button"
            className={`nav-item ${secao === "produtos" ? "active" : ""}`}
            onClick={() => irPara("produtos")}
          >
            <span className="nav-item-left">
              <Package size={16} />
              <span>Produtos</span>
            </span>
            <span className="nav-badge">{produtos.length}</span>
          </button>

          <button
            type="button"
            className={`nav-item ${secao === "reposicao" ? "active" : ""}`}
            onClick={() => irPara("reposicao")}
          >
            <span className="nav-item-left">
              <AlertCircle size={16} />
              <span>Reposição</span>
            </span>
            <span className={`nav-badge ${resumo.abaixoDoMinimo > 0 ? "alert" : ""}`}>
              {resumo.abaixoDoMinimo}
            </span>
          </button>

          <button
            type="button"
            className={`nav-item ${secao === "historico" ? "active" : ""}`}
            onClick={() => irPara("historico")}
          >
            <span className="nav-item-left">
              <History size={16} />
              <span>Movimentações</span>
            </span>
            <span className="nav-badge">
              {secao === "historico" ? historico.length : movRecentes.length}
            </span>
          </button>
        </nav>

        <div className="sidebar-group">
          <span className="sidebar-label">Ferramentas</span>
          <button type="button" className="nav-item" onClick={exportarCsv}>
            <span className="nav-item-left">
              <Download size={16} />
              <span>Exportar CSV</span>
            </span>
          </button>
          {modo === "demo" && (
            <button type="button" className="nav-item" onClick={resetarDemo}>
              <span className="nav-item-left">
                <RotateCcw size={16} />
                <span>Restaurar demo</span>
              </span>
            </button>
          )}
        </div>

        <div className="sidebar-spacer" />

        <div className="sidebar-footer">
          <div
            className="db-status"
            title={
              modo === "neon"
                ? "Conectado ao PostgreSQL (Neon via Drizzle ORM)"
                : "Modo local de demonstração (configure DATABASE_URL para Neon)"
            }
          >
            <span className="db-status-left">
              <span className={`status-dot ${modo === "neon" ? "ok" : "warn"}`} />
              <span>
                {IS_STATIC_DEMO
                  ? "Demo Online"
                  : modo === "neon"
                    ? "Neon PostgreSQL"
                    : "Demo Local"}
              </span>
            </span>
          </div>

          <button
            type="button"
            className="nav-item"
            onClick={alternarTema}
            aria-label={tema === "escuro" ? "Mudar para tema claro" : "Mudar para tema escuro"}
          >
            <span className="nav-item-left">
              {tema === "escuro" ? <Sun size={16} /> : <Moon size={16} />}
              <span>{tema === "escuro" ? "Tema claro" : "Tema escuro"}</span>
            </span>
          </button>
        </div>
      </aside>

      {/* Conteúdo principal */}
      <div className="main-wrap">
        <div className="mobile-bar">
          <button
            type="button"
            className="btn btn-icon"
            onClick={() => setMenuAberto((v) => !v)}
            aria-label="Abrir menu"
          >
            <Menu size={17} />
          </button>
          <strong style={{ fontSize: "0.95rem" }}>Controle de Estoque</strong>
          <button
            type="button"
            className="btn btn-icon"
            onClick={alternarTema}
            aria-label="Alternar tema"
          >
            {tema === "escuro" ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>

        <header className="page-header">
          <div>
            <h1>{tituloPagina}</h1>
            <p>{subtituloPagina}</p>
          </div>

          <div className="header-actions">
            <button
              type="button"
              className="btn hide-mobile"
              onClick={exportarCsv}
            >
              <Download size={14} />
              Exportar
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                setProdutoEdicao(null);
                setDrawerProdutoAberto(true);
              }}
            >
              <Plus size={15} />
              <span>Novo produto</span>
              <span className="kbd hide-mobile">N</span>
            </button>
          </div>
        </header>

        <main className="content">
          {IS_STATIC_DEMO && (
            <div className="demo-notice" role="note">
              <div className="demo-notice-text">
                <strong>Versão de demonstração online (acesso rápido no navegador)</strong>
                <span>
                  As alterações ficam salvas apenas no seu navegador (localStorage). Para rodar a
                  versão completa com API REST, movimentações atômicas e banco PostgreSQL (Neon +
                  Drizzle ORM), baixe o repositório e siga o README.
                </span>
              </div>
              <a
                href={REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="demo-notice-link"
              >
                <span>Baixar versão completa</span>
                <ExternalLink size={13} />
              </a>
            </div>
          )}

          {erro && (
            <div className="error-banner" role="alert">
              <span>{erro}</span>
              <button
                type="button"
                className="btn btn-icon btn-ghost"
                onClick={() => setErro("")}
                aria-label="Fechar aviso"
              >
                <X size={15} />
              </button>
            </div>
          )}

          {/* Barra unificada de indicadores */}
          <section className="metrics-strip" aria-label="Indicadores do estoque">
            <div className="metric-cell">
              <div className="metric-top">
                <span>Valor em estoque</span>
              </div>
              <div className="metric-val">{brl(resumo.valorTotalCentavos)}</div>
              <div className="metric-foot">
                Ticket médio <strong className="mono">{brl(ticketMedio)}</strong>
              </div>
            </div>

            <div className="metric-cell">
              <div className="metric-top">
                <span>Produtos</span>
              </div>
              <div className="metric-val">{resumo.totalProdutos}</div>
              <div className="metric-foot">
                {resumo.totalCategorias}{" "}
                {resumo.totalCategorias === 1 ? "categoria" : "categorias"} · {resumo.saudaveis}{" "}
                {resumo.saudaveis === 1 ? "normal" : "normais"}
              </div>
            </div>

            <div className="metric-cell">
              <div className="metric-top">
                <span>Unidades totais</span>
              </div>
              <div className="metric-val">{resumo.itensEmEstoque.toLocaleString("pt-BR")}</div>
              <div className="metric-foot">
                {resumo.esgotados}{" "}
                {resumo.esgotados === 1 ? "item esgotado" : "itens esgotados"}
              </div>
            </div>

            <button
              type="button"
              className={`metric-cell clickable ${
                secao === "produtos" && filtroStatus === "baixo" ? "active" : ""
              }`}
              onClick={() => {
                if (secao !== "produtos") {
                  setSecao("reposicao");
                } else {
                  setFiltroStatus((f) => (f === "baixo" ? "todos" : "baixo"));
                }
              }}
            >
              <div className="metric-top">
                <span>Abaixo do mínimo</span>
                {resumo.abaixoDoMinimo > 0 && <span className="status-dot danger" />}
              </div>
              <div className={`metric-val ${resumo.abaixoDoMinimo > 0 ? "danger" : ""}`}>
                {resumo.abaixoDoMinimo}
              </div>
              <div className="metric-foot">
                {resumo.abaixoDoMinimo > 0
                  ? filtroStatus === "baixo"
                    ? "Mostrando itens críticos"
                    : "Clique para filtrar"
                  : "Tudo em nível normal"}
              </div>
            </button>
          </section>

          {secao === "produtos" && (
            <>
              {!carregando && (
                <AnalisePainel
                  categorias={categorias}
                  categoriaSelecionada={filtroCategoria}
                  onSelecionarCategoria={setFiltroCategoria}
                />
              )}

              <section className="panel">
                <div className="panel-toolbar">
                  <div className="toolbar-left">
                    <label className="search-input">
                      <Search size={15} />
                      <input
                        ref={buscaRef}
                        type="search"
                        value={busca}
                        onChange={(e) => setBusca(e.target.value)}
                        placeholder="Buscar por nome, SKU ou categoria..."
                        aria-label="Buscar produto"
                      />
                      <span className="kbd hide-mobile">/</span>
                    </label>
                  </div>

                  <div className="toolbar-right">
                    <div className="seg-filter" role="group" aria-label="Filtrar por situação">
                      <button
                        type="button"
                        className={`seg-btn ${filtroStatus === "todos" ? "active" : ""}`}
                        onClick={() => setFiltroStatus("todos")}
                      >
                        Todos
                      </button>
                      <button
                        type="button"
                        className={`seg-btn ${filtroStatus === "baixo" ? "active" : ""}`}
                        onClick={() => setFiltroStatus("baixo")}
                      >
                        Baixo ({resumo.abaixoDoMinimo})
                      </button>
                      <button
                        type="button"
                        className={`seg-btn ${filtroStatus === "esgotado" ? "active" : ""}`}
                        onClick={() => setFiltroStatus("esgotado")}
                      >
                        Zerado ({resumo.esgotados})
                      </button>
                      <button
                        type="button"
                        className={`seg-btn ${filtroStatus === "saudavel" ? "active" : ""}`}
                        onClick={() => setFiltroStatus("saudavel")}
                      >
                        Normal
                      </button>
                    </div>

                    <select
                      className="select-box"
                      aria-label="Filtrar por categoria"
                      value={filtroCategoria}
                      onChange={(e) => setFiltroCategoria(e.target.value)}
                    >
                      <option value="todas">Todas categorias</option>
                      {categoriasDisponiveis.map((cat) => (
                        <option key={cat} value={cat}>
                          {cat}
                        </option>
                      ))}
                    </select>

                    <select
                      className="select-box"
                      aria-label="Ordenar produtos"
                      value={ordenacao}
                      onChange={(e) => setOrdenacao(e.target.value as Ordenacao)}
                    >
                      <option value="nome">Nome (A–Z)</option>
                      <option value="menor_estoque">Menor estoque</option>
                      <option value="maior_valor">Maior valor total</option>
                      <option value="maior_preco">Maior preço unit.</option>
                      <option value="recentes">Mais recentes</option>
                    </select>
                  </div>
                </div>

                {carregando ? (
                  <div className="skeleton-wrap">
                    <div className="skeleton-row" />
                    <div className="skeleton-row" />
                    <div className="skeleton-row" />
                    <div className="skeleton-row" />
                  </div>
                ) : produtos.length === 0 ? (
                  <div className="empty-state">
                    <strong>Nenhum produto cadastrado</strong>
                    <p>Comece adicionando um item para gerenciar estoque, preços e alertas.</p>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => {
                        setProdutoEdicao(null);
                        setDrawerProdutoAberto(true);
                      }}
                    >
                      <Plus size={15} />
                      Novo produto
                    </button>
                  </div>
                ) : produtosFiltrados.length === 0 ? (
                  <div className="empty-state">
                    <strong>Nenhum produto encontrado</strong>
                    <p>Tente outro termo de busca ou limpe os filtros ativos.</p>
                    <button
                      type="button"
                      className="btn"
                      onClick={() => {
                        setBusca("");
                        setFiltroStatus("todos");
                        setFiltroCategoria("todas");
                      }}
                    >
                      Limpar filtros
                    </button>
                  </div>
                ) : (
                  <div className="table-scroll">
                    <table>
                      <thead>
                        <tr>
                          <th>Produto</th>
                          <th className="num">Preço unit.</th>
                          <th className="num">Valor total</th>
                          <th>Situação</th>
                          <th>Quantidade</th>
                          <th className="num">Ações</th>
                        </tr>
                      </thead>
                      <tbody>
                        {produtosFiltrados.map((p) => {
                          const esgotado = p.quantidade === 0;
                          const baixo = !esgotado && p.quantidade < p.estoqueMinimo;
                          const estado = esgotado ? "zero" : baixo ? "low" : "ok";
                          const rotulo = esgotado ? "Esgotado" : baixo ? "Baixo" : "Normal";

                          return (
                            <tr
                              key={p.id}
                              className={linhaDestaque === p.id ? "row-flash" : ""}
                            >
                              <td>
                                <div className="prod-row">
                                  <div className="prod-avatar" aria-hidden="true">
                                    {iniciais(p.nome)}
                                  </div>
                                  <div>
                                    <div className="prod-title">{p.nome}</div>
                                    <div className="prod-sub">
                                      {p.sku && <span className="mono">{p.sku}</span>}
                                      {p.sku && <span>·</span>}
                                      <span>{p.categoria}</span>
                                    </div>
                                  </div>
                                </div>
                              </td>
                              <td className="num mono">{brl(p.precoCentavos)}</td>
                              <td className="num mono" style={{ fontWeight: 600 }}>
                                {brl(p.precoCentavos * p.quantidade)}
                              </td>
                              <td>
                                <span className={`status-pill ${estado}`}>
                                  <span className={`status-dot ${estado === "zero" ? "danger" : estado === "low" ? "warn" : "ok"}`} />
                                  {rotulo}
                                </span>
                                <div className="min-note mono">mín. {p.estoqueMinimo}</div>
                              </td>
                              <td>
                                <div className="stock-meta">
                                  <div className="stepper">
                                    <button
                                      type="button"
                                      className="stepper-btn"
                                      disabled={salvando || p.quantidade <= 0}
                                      onClick={() => movimentar(p, "saida", 1, "Saída rápida (-1)")}
                                      aria-label={`Retirar 1 de ${p.nome}`}
                                    >
                                      −
                                    </button>
                                    <span className="stepper-val mono">{p.quantidade}</span>
                                    <button
                                      type="button"
                                      className="stepper-btn"
                                      disabled={salvando}
                                      onClick={() => movimentar(p, "entrada", 1, "Entrada rápida (+1)")}
                                      aria-label={`Adicionar 1 a ${p.nome}`}
                                    >
                                      +
                                    </button>
                                  </div>

                                  <button
                                    type="button"
                                    className="btn btn-sm"
                                    disabled={salvando}
                                    onClick={() => setProdutoMov(p)}
                                    title="Registrar entrada ou saída em lote"
                                  >
                                    <ArrowUpDown size={12} />
                                    Lote
                                  </button>
                                </div>
                              </td>
                              <td>
                                <div className="row-actions">
                                  {confirmandoDelete === p.id ? (
                                    <>
                                      <button
                                        type="button"
                                        className="btn btn-sm btn-danger-solid"
                                        onClick={() => apagar(p)}
                                      >
                                        Confirmar
                                      </button>
                                      <button
                                        type="button"
                                        className="btn btn-sm"
                                        onClick={() => setConfirmandoDelete(null)}
                                      >
                                        Cancelar
                                      </button>
                                    </>
                                  ) : (
                                    <>
                                      <button
                                        type="button"
                                        className="btn btn-icon btn-ghost"
                                        onClick={() => {
                                          setProdutoEdicao(p);
                                          setDrawerProdutoAberto(true);
                                        }}
                                        aria-label={`Editar ${p.nome}`}
                                        title="Editar"
                                      >
                                        <Pencil size={14} />
                                      </button>
                                      <button
                                        type="button"
                                        className="btn btn-icon btn-danger"
                                        onClick={() => setConfirmandoDelete(p.id)}
                                        aria-label={`Apagar ${p.nome}`}
                                        title="Apagar"
                                      >
                                        <Trash2 size={14} />
                                      </button>
                                    </>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </>
          )}

          {secao === "reposicao" && (
            <section className="panel">
              {itensReposicao.length === 0 ? (
                <div className="empty-state">
                  <strong>Nenhum item precisando de reposição</strong>
                  <p>Todos os produtos estão com estoque igual ou acima do mínimo definido.</p>
                  <button type="button" className="btn" onClick={() => setSecao("produtos")}>
                    Voltar para produtos
                  </button>
                </div>
              ) : (
                <div className="restock-list">
                  {itensReposicao.map((p) => {
                    const sugestao = Math.max(p.estoqueMinimo * 2 - p.quantidade, 1);
                    const esgotado = p.quantidade === 0;
                    return (
                      <div key={p.id} className="restock-row">
                        <div className="restock-info">
                          <div className="prod-avatar">{iniciais(p.nome)}</div>
                          <div>
                            <div className="prod-title">{p.nome}</div>
                            <div className="prod-sub">
                              <span className="mono">{p.sku}</span>
                              <span>·</span>
                              <span>{p.categoria}</span>
                              <span className={`status-pill ${esgotado ? "zero" : "low"}`}>
                                {esgotado ? "Esgotado" : "Abaixo do mínimo"}
                              </span>
                            </div>
                          </div>
                        </div>

                        <div className="restock-metrics">
                          <div className="restock-stat">
                            <span>Atual / Mínimo</span>
                            <strong className="mono">
                              {p.quantidade} / {p.estoqueMinimo}
                            </strong>
                          </div>
                          <div className="restock-stat">
                            <span>Custo sugerido</span>
                            <strong className="mono">{brl(sugestao * p.precoCentavos)}</strong>
                          </div>
                          <button
                            type="button"
                            className="btn btn-brand"
                            disabled={salvando}
                            onClick={() =>
                              movimentar(p, "entrada", sugestao, "Reposição automática sugerida")
                            }
                          >
                            Repor +{sugestao} un.
                          </button>
                          <button
                            type="button"
                            className="btn"
                            disabled={salvando}
                            onClick={() => setProdutoMov(p)}
                          >
                            Personalizar
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {secao === "historico" && (
            <section className="panel">
              <div className="panel-toolbar">
                <div className="toolbar-left">
                  <label className="search-input">
                    <Search size={15} />
                    <input
                      type="search"
                      value={buscaMov}
                      onChange={(e) => setBuscaMov(e.target.value)}
                      placeholder="Filtrar por produto ou observação..."
                      aria-label="Filtrar movimentações"
                    />
                  </label>
                </div>
                <div className="toolbar-right">
                  <div className="seg-filter">
                    <button
                      type="button"
                      className={`seg-btn ${filtroMov === "todas" ? "active" : ""}`}
                      onClick={() => setFiltroMov("todas")}
                    >
                      Todas
                    </button>
                    <button
                      type="button"
                      className={`seg-btn ${filtroMov === "entrada" ? "active" : ""}`}
                      onClick={() => setFiltroMov("entrada")}
                    >
                      Entradas
                    </button>
                    <button
                      type="button"
                      className={`seg-btn ${filtroMov === "saida" ? "active" : ""}`}
                      onClick={() => setFiltroMov("saida")}
                    >
                      Saídas
                    </button>
                  </div>
                </div>
              </div>

              {carregandoHist ? (
                <div className="skeleton-wrap">
                  <div className="skeleton-row" />
                  <div className="skeleton-row" />
                  <div className="skeleton-row" />
                </div>
              ) : movimentacoesFiltradas.length === 0 ? (
                <div className="empty-state">
                  <strong>Nenhuma movimentação encontrada</strong>
                  <p>Entradas e saídas realizadas aparecerão aqui com data e saldo resultante.</p>
                </div>
              ) : (
                <div className="table-scroll">
                  <table>
                    <thead>
                      <tr>
                        <th>Data / Hora</th>
                        <th>Produto</th>
                        <th>Tipo</th>
                        <th className="num">Quantidade</th>
                        <th className="num">Saldo após</th>
                        <th>Observação</th>
                      </tr>
                    </thead>
                    <tbody>
                      {movimentacoesFiltradas.map((m) => (
                        <tr key={m.id}>
                          <td className="mono" style={{ fontSize: "0.78rem", color: "var(--text-3)" }}>
                            {dataHoraCompleta(m.criadoEm)}
                          </td>
                          <td style={{ fontWeight: 600 }}>{m.produtoNome}</td>
                          <td>
                            <span className={`status-pill ${m.tipo === "entrada" ? "ok" : "low"}`}>
                              {m.tipo === "entrada" ? "Entrada" : "Saída"}
                            </span>
                          </td>
                          <td
                            className={`num mono ${m.tipo === "entrada" ? "delta-in" : "delta-out"}`}
                          >
                            {m.tipo === "entrada" ? `+${m.quantidade}` : `−${m.quantidade}`}
                          </td>
                          <td className="num mono">{m.saldoApos} un.</td>
                          <td style={{ color: "var(--text-2)" }}>{m.observacao || "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}
        </main>
      </div>

      <ProdutoModal
        aberto={drawerProdutoAberto}
        produtoEdicao={produtoEdicao}
        salvando={salvando}
        onFechar={() => {
          setDrawerProdutoAberto(false);
          setProdutoEdicao(null);
        }}
        onSalvar={salvarProduto}
      />

      <MovimentacaoModal
        produto={produtoMov}
        enviando={salvando}
        onFechar={() => setProdutoMov(null)}
        onConfirmar={movimentar}
      />

      {toast && (
        <div className="toast" role="status" aria-live="polite">
          <Check size={14} />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}
