"use client";

import { FormEvent, useEffect, useState } from "react";
import { X } from "lucide-react";
import { centavosParaInput, reaisParaCentavos } from "@/lib/format";
import { CATEGORIAS_PADRAO, type ProdutoDTO } from "@/lib/types";

export type ProdutoFormPayload = {
  nome: string;
  sku: string;
  categoria: string;
  precoCentavos: number;
  quantidade: number;
  estoqueMinimo: number;
};

type Props = {
  aberto: boolean;
  produtoEdicao: ProdutoDTO | null;
  salvando: boolean;
  onFechar: () => void;
  onSalvar: (dados: ProdutoFormPayload, idEdicao?: number) => Promise<boolean>;
};

function sugerirSkuLocal(nome: string, categoria: string) {
  const c =
    (categoria || "PRD")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]/g, "")
      .slice(0, 3)
      .toUpperCase() || "PRD";
  const n =
    (nome || "ITM")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-zA-Z0-9]/g, "")
      .slice(0, 3)
      .toUpperCase() || "ITM";
  return `${c}-${n}-${Math.floor(100 + Math.random() * 900)}`;
}

export function ProdutoModal({ aberto, produtoEdicao, salvando, onFechar, onSalvar }: Props) {
  const [nome, setNome] = useState("");
  const [sku, setSku] = useState("");
  const [categoria, setCategoria] = useState<string>("Periféricos");
  const [preco, setPreco] = useState("");
  const [quantidade, setQuantidade] = useState("10");
  const [estoqueMinimo, setEstoqueMinimo] = useState("5");
  const [erroLocal, setErroLocal] = useState("");

  useEffect(() => {
    if (!aberto) return;
    setErroLocal("");
    if (produtoEdicao) {
      setNome(produtoEdicao.nome);
      setSku(produtoEdicao.sku);
      setCategoria(produtoEdicao.categoria || "Geral");
      setPreco(centavosParaInput(produtoEdicao.precoCentavos));
      setQuantidade(String(produtoEdicao.quantidade));
      setEstoqueMinimo(String(produtoEdicao.estoqueMinimo));
    } else {
      setNome("");
      setSku("");
      setCategoria("Periféricos");
      setPreco("");
      setQuantidade("10");
      setEstoqueMinimo("5");
    }
  }, [aberto, produtoEdicao]);

  if (!aberto) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const precoCentavos = reaisParaCentavos(preco);
    const qtd = Number(quantidade);
    const min = Number(estoqueMinimo);

    if (!nome.trim()) {
      setErroLocal("Informe o nome do produto.");
      return;
    }
    if (!Number.isInteger(precoCentavos) || precoCentavos <= 0) {
      setErroLocal("Informe um preço válido maior que R$ 0,00.");
      return;
    }
    if (!produtoEdicao && (!Number.isInteger(qtd) || qtd < 0)) {
      setErroLocal("A quantidade inicial deve ser um inteiro maior ou igual a zero.");
      return;
    }
    if (!Number.isInteger(min) || min < 0) {
      setErroLocal("O estoque mínimo deve ser um inteiro maior ou igual a zero.");
      return;
    }

    setErroLocal("");
    const ok = await onSalvar(
      {
        nome: nome.trim(),
        sku: sku.trim().toUpperCase(),
        categoria: categoria.trim() || "Geral",
        precoCentavos,
        quantidade: produtoEdicao ? produtoEdicao.quantidade : qtd,
        estoqueMinimo: min,
      },
      produtoEdicao?.id
    );
    if (ok) onFechar();
  }

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-produto-titulo"
      onClick={(e) => {
        if (e.target === e.currentTarget && !salvando) onFechar();
      }}
    >
      <div className="drawer-panel">
        <div className="drawer-header">
          <div>
            <h3 id="drawer-produto-titulo">
              {produtoEdicao ? "Editar produto" : "Novo produto"}
            </h3>
            <p>
              {produtoEdicao
                ? "Atualize os dados cadastrais, preço ou alerta mínimo."
                : "Cadastre um novo item no catálogo de estoque."}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-icon btn-ghost"
            onClick={onFechar}
            aria-label="Fechar painel"
            disabled={salvando}
          >
            <X size={16} />
          </button>
        </div>

        <form className="drawer-form" onSubmit={handleSubmit}>
          <div className="drawer-body">
            {erroLocal && (
              <div className="error-banner" role="alert">
                <span>{erroLocal}</span>
              </div>
            )}

            <div className="field">
              <label htmlFor="prod-nome">Nome do produto *</label>
              <input
                id="prod-nome"
                value={nome}
                maxLength={80}
                autoFocus
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex.: Teclado Mecânico 75%"
              />
            </div>

            <div className="field">
              <label htmlFor="prod-cat">Categoria</label>
              <select
                id="prod-cat"
                value={categoria}
                onChange={(e) => setCategoria(e.target.value)}
              >
                {CATEGORIAS_PADRAO.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
                {!CATEGORIAS_PADRAO.includes(categoria as (typeof CATEGORIAS_PADRAO)[number]) && (
                  <option value={categoria}>{categoria}</option>
                )}
              </select>
            </div>

            <div className="field">
              <label htmlFor="prod-sku">Código SKU (opcional)</label>
              <div className="sku-row">
                <input
                  id="prod-sku"
                  className="mono"
                  value={sku}
                  maxLength={32}
                  onChange={(e) => setSku(e.target.value.toUpperCase())}
                  placeholder="Gerado automaticamente"
                />
                <button
                  type="button"
                  className="btn"
                  style={{ height: 38 }}
                  onClick={() => setSku(sugerirSkuLocal(nome, categoria))}
                >
                  Gerar
                </button>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="field">
                <label htmlFor="prod-preco">Preço unitário *</label>
                <div className="input-prefix">
                  <span>R$</span>
                  <input
                    id="prod-preco"
                    className="mono"
                    inputMode="decimal"
                    value={preco}
                    onChange={(e) => setPreco(e.target.value)}
                    placeholder="149,90"
                  />
                </div>
              </div>

              <div className="field">
                <label htmlFor="prod-min">Estoque mínimo</label>
                <input
                  id="prod-min"
                  className="mono"
                  type="number"
                  min={0}
                  value={estoqueMinimo}
                  onChange={(e) => setEstoqueMinimo(e.target.value)}
                />
              </div>
            </div>

            {!produtoEdicao && (
              <div className="field">
                <label htmlFor="prod-qtd">Quantidade inicial</label>
                <input
                  id="prod-qtd"
                  className="mono"
                  type="number"
                  min={0}
                  value={quantidade}
                  onChange={(e) => setQuantidade(e.target.value)}
                />
              </div>
            )}
          </div>

          <div className="drawer-footer">
            <button type="button" className="btn" onClick={onFechar} disabled={salvando}>
              Cancelar
            </button>
            <button type="submit" className="btn btn-primary" disabled={salvando}>
              {salvando ? "Salvando..." : produtoEdicao ? "Salvar alterações" : "Cadastrar produto"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
