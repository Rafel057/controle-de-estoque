import { NextResponse } from "next/server";
import { criarProduto, listarEstoque } from "@/lib/estoque-store";
import { ehInteiro, erro, lerCorpo } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const dados = await listarEstoque();
    return NextResponse.json(dados);
  } catch (e) {
    console.error(e);
    return erro("Erro ao consultar o banco de dados.", 500);
  }
}

export async function POST(req: Request) {
  const corpo = await lerCorpo(req);
  if (!corpo) return erro("Corpo inválido: envie um objeto JSON.");

  const {
    nome,
    sku = "",
    categoria = "Geral",
    precoCentavos,
    quantidade = 0,
    estoqueMinimo = 5,
  } = corpo;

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
  if (!ehInteiro(quantidade) || quantidade < 0) {
    return erro("A quantidade deve ser um inteiro igual ou maior que zero.");
  }
  if (!ehInteiro(estoqueMinimo) || estoqueMinimo < 0) {
    return erro("O estoque mínimo deve ser um inteiro igual ou maior que zero.");
  }

  try {
    const criado = await criarProduto({
      nome,
      sku,
      categoria,
      precoCentavos,
      quantidade,
      estoqueMinimo,
    });
    return NextResponse.json(criado, { status: 201 });
  } catch (e) {
    console.error(e);
    return erro("Erro ao cadastrar o produto.", 500);
  }
}
