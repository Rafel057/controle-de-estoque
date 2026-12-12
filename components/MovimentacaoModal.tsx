"use client";

import { FormEvent, useEffect, useState } from "react";
import { X } from "lucide-react";
import type { ProdutoDTO, TipoMovimento } from "@/lib/types";

type Props = {
  produto: ProdutoDTO | null;
  enviando: boolean;
  onFechar: () => void;
  onConfirmar: (
    produto: ProdutoDTO,
    tipo: TipoMovimento,
    quantidade: number,
    observacao: string
  ) => Promise<boolean>;
};

const ATALHOS = [1, 5, 10, 25, 50];

export function MovimentacaoModal({ produto, enviando, onFechar, onConfirmar }: Props) {
  const [tipo, setTipo] = useState<TipoMovimento>("entrada");
  const [quantidade, setQuantidade] = useState("5");
  const [observacao, setObservacao] = useState("");

  useEffect(() => {
    if (!produto) return;
    setTipo(produto.quantidade < produto.estoqueMinimo ? "entrada" : "saida");
    setQuantidade("5");
    setObservacao("");
  }, [produto]);

  if (!produto) return null;

  const qtdNum = Number(quantidade);
  const qtdValida = Number.isInteger(qtdNum) && qtdNum > 0;
  const saldoPrevisto = qtdValida
    ? tipo === "entrada"
      ? produto.quantidade + qtdNum
      : produto.quantidade - qtdNum
    : produto.quantidade;
  const insuficiente = tipo === "saida" && qtdValida && saldoPrevisto < 0;
  const ficaraBaixo = !insuficiente && saldoPrevisto < produto.estoqueMinimo;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!produto || !qtdValida || insuficiente) return;
    const ok = await onConfirmar(produto, tipo, qtdNum, observacao);
    if (ok) onFechar();
  }

  return (
    <div
      className="drawer-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-mov-titulo"
      onClick={(e) => {
        if (e.target === e.currentTarget && !enviando) onFechar();
      }}
    >
      <div className="drawer-panel">
        <div className="drawer-header">
          <div>
            <h3 id="drawer-mov-titulo">Movimentar em lote</h3>
            <p>
              {produto.nome} · <span className="mono">{produto.sku}</span>
            </p>
          </div>
          <button
            type="button"
            className="btn btn-icon btn-ghost"
            onClick={onFechar}
            aria-label="Fechar painel"
            disabled={enviando}
          >
            <X size={16} />
          </button>
        </div>

        <form className="drawer-form" onSubmit={handleSubmit}>
          <div className="drawer-body">
            <div className="type-switch" role="radiogroup" aria-label="Tipo de movimentação">
              <button
                type="button"
                className={`type-opt entrada ${tipo === "entrada" ? "active" : ""}`}
                onClick={() => setTipo("entrada")}
                aria-pressed={tipo === "entrada"}
              >
                + Entrada
              </button>
              <button
                type="button"
                className={`type-opt saida ${tipo === "saida" ? "active" : ""}`}
                onClick={() => setTipo("saida")}
                aria-pressed={tipo === "saida"}
              >
                − Saída
              </button>
            </div>

            <div className="field">
              <label htmlFor="mov-qtd">Quantidade</label>
              <input
                id="mov-qtd"
                className="mono"
                type="number"
                min={1}
                max={1000000}
                value={quantidade}
                onChange={(e) => setQuantidade(e.target.value)}
                autoFocus
              />
              <div className="quick-chips">
                {ATALHOS.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className="btn btn-sm mono"
                    onClick={() => setQuantidade(String(n))}
                  >
                    +{n}
                  </button>
                ))}
              </div>
            </div>

            <div className="field">
              <label htmlFor="mov-obs">Motivo / Observação (opcional)</label>
              <input
                id="mov-obs"
                value={observacao}
                maxLength={140}
                onChange={(e) => setObservacao(e.target.value)}
                placeholder={
                  tipo === "entrada"
                    ? "Ex.: Reposição fornecedor NF #204"
                    : "Ex.: Venda balcão / Pedido #1055"
                }
              />
            </div>

            <div className={`preview-box ${insuficiente ? "invalid" : ficaraBaixo ? "warn" : ""}`}>
              <span>
                {insuficiente
                  ? "Estoque insuficiente"
                  : ficaraBaixo
                    ? `Abaixo do mínimo (${produto.estoqueMinimo})`
                    : "Saldo projetado"}
              </span>
              <span className="mono" style={{ fontWeight: 700 }}>
                {produto.quantidade} → {insuficiente ? "—" : saldoPrevisto}
              </span>
            </div>
          </div>

          <div className="drawer-footer">
            <button type="button" className="btn" onClick={onFechar} disabled={enviando}>
              Cancelar
            </button>
            <button
              type="submit"
              className={`btn ${tipo === "entrada" ? "btn-brand" : "btn-primary"}`}
              disabled={enviando || !qtdValida || insuficiente}
            >
              {enviando
                ? "Registrando..."
                : tipo === "entrada"
                  ? `Registrar entrada (+${qtdValida ? qtdNum : 0})`
                  : `Registrar saída (−${qtdValida ? qtdNum : 0})`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
