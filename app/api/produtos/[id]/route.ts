import { NextResponse } from "next/server";
import { apagarProduto, atualizarProduto } from "@/lib/estoque-store";
import { ehInteiro, erro, lerCorpo, lerId } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = lerId((await params).id);
  if (id === null) return erro("ID inválido.");

  const corpo = await lerCorpo(req);
  if (!corpo) return erro("Corpo inválido: envie um objeto JSON.");

  const { nome, sku = "", categoria = "Geral", precoCentavos, estoqueMinimo } = corpo;

  if (typeof nome !== "string" || nome.trim().length === 0) {
    return erro("O nome é obrigatório.");
  }
  if (nome.trim().length > 80) {
    return erro("O nome pode ter no máximo 80 caracteres.");
  }
  if (typeof sku !== "string" || sku.trim().length > 32) {
    return erro("O código SKU pode ter no máximo 32 caracteres.");
  }
  if (typeof categoria !== "string" || categoria.trim().length > 40) {
    return erro("A categoria pode ter no máximo 40 caracteres.");
  }
  if (!ehInteiro(precoCentavos) || precoCentavos <= 0) {
    return erro("O preço deve ser um número inteiro de centavos maior que zero.");
  }
  if (!ehInteiro(estoqueMinimo) || estoqueMinimo < 0) {
    return erro("O estoque mínimo deve ser um inteiro igual ou maior que zero.");
  }

  try {
    const atualizado = await atualizarProduto(id, {
      nome,
      sku,
      categoria,
      precoCentavos,
      estoqueMinimo,
    });
    if (!atualizado) return erro("Produto não encontrado.", 404);
    return NextResponse.json(atualizado);
  } catch (e) {
    console.error(e);
    return erro("Erro ao atualizar o produto.", 500);
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const id = lerId((await params).id);
  if (id === null) return erro("ID inválido.");

  try {
    const apagado = await apagarProduto(id);
    if (!apagado) return erro("Produto não encontrado.", 404);
    return NextResponse.json({ ok: true });
  } catch (e) {
    console.error(e);
    return erro("Erro ao apagar o produto.", 500);
  }
}
