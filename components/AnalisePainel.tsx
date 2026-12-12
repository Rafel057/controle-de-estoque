"use client";

import { brl } from "@/lib/format";
import type { CategoriaResumo } from "@/lib/types";

const CORES_CAT = ["#0f766e", "#2563eb", "#d97706", "#52525b", "#059669", "#71717a"];

type Props = {
  categorias: CategoriaResumo[];
  categoriaSelecionada: string;
  onSelecionarCategoria: (cat: string) => void;
};

export function AnalisePainel({
  categorias,
  categoriaSelecionada,
  onSelecionarCategoria,
}: Props) {
  if (categorias.length === 0) return null;

  return (
    <section className="cat-bar-card" aria-label="Distribuição de valor por categoria">
      <div className="cat-bar-head">
        <span className="cat-bar-title">Distribuição por categoria</span>
        {categoriaSelecionada !== "todas" ? (
          <button
            type="button"
            className="btn btn-sm btn-ghost"
            onClick={() => onSelecionarCategoria("todas")}
          >
            Limpar filtro ({categoriaSelecionada})
          </button>
        ) : (
          <span className="cat-bar-sub">Clique em uma categoria para filtrar</span>
        )}
      </div>

      <div className="seg-track" role="img" aria-label="Proporção do valor em estoque por categoria">
        {categorias.map((cat, i) =>
          cat.percentualValor > 0 ? (
            <div
              key={cat.categoria}
              className="seg-part"
              style={{
                width: `${cat.percentualValor}%`,
                background: CORES_CAT[i % CORES_CAT.length],
                opacity:
                  categoriaSelecionada === "todas" || categoriaSelecionada === cat.categoria
                    ? 1
                    : 0.25,
              }}
              title={`${cat.categoria}: ${brl(cat.valorCentavos)} (${cat.percentualValor.toFixed(1)}%)`}
              onClick={() =>
                onSelecionarCategoria(categoriaSelecionada === cat.categoria ? "todas" : cat.categoria)
              }
            />
          ) : null
        )}
      </div>

      <div className="cat-legend">
        {categorias.map((cat, i) => {
          const ativa = categoriaSelecionada === cat.categoria;
          return (
            <button
              key={cat.categoria}
              type="button"
              className={`cat-chip ${ativa ? "active" : ""}`}
              onClick={() => onSelecionarCategoria(ativa ? "todas" : cat.categoria)}
              aria-pressed={ativa}
            >
              <span className="cat-dot" style={{ background: CORES_CAT[i % CORES_CAT.length] }} />
              <span>{cat.categoria}</span>
              <span className="cat-pct mono">
                {cat.percentualValor.toFixed(0)}% · {brl(cat.valorCentavos)}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
