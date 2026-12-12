import { NextResponse } from "next/server";
import { movimentarProduto } from "@/lib/estoque-store";
import { ehInteiro, erro, lerCorpo, lerId } from "@/lib/http";

export const dynamic = "force-dynamic";

const LIMITE_POR_MOVIMENTO = 1_000_000;

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = lerId((await params).id);
  if (id === null) return erro("ID inválido.");

  const corpo = await lerCorpo(req);
  if (!corpo) return erro("Corpo inválido: envie um objeto JSON.");

  const { tipo, quantidade, observacao = "" } = corpo;
  if (tipo !== "entrada" && tipo !== "saida") {
    return erro('O tipo deve ser "entrada" ou "saida".');
  }
  if (!ehInteiro(quantidade) || quantidade <= 0) {
    return erro("A quantidade deve ser um inteiro maior que zero.");
  }
  if (quantidade > LIMITE_POR_MOVIMENTO) {
    return erro(`A quantidade por movimentação pode ser no máximo ${LIMITE_POR_MOVIMENTO}.`);
  }
  if (typeof observacao !== "string" || observacao.trim().length > 140) {
    return erro("A observação pode ter no máximo 140 caracteres.");
  }

  try {
    const resultado = await movimentarProduto(id, tipo, quantidade, observacao);
    if (resultado.ok) return NextResponse.json(resultado.produto);
    if (resultado.motivo === "nao_encontrado") return erro("Produto não encontrado.", 404);
    return erro("Estoque insuficiente.");
  } catch (e) {
    console.error(e);
    return erro("Erro ao movimentar o estoque.", 500);
  }
}
