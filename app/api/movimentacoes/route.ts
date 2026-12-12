import { NextResponse } from "next/server";
import { listarMovimentacoes } from "@/lib/estoque-store";
import { erro } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const limiteParam = Number(url.searchParams.get("limite") ?? "60");
    const limite = Number.isFinite(limiteParam) && limiteParam > 0 ? Math.floor(limiteParam) : 60;
    const movimentacoes = await listarMovimentacoes(limite);
    return NextResponse.json({ movimentacoes });
  } catch (e) {
    console.error(e);
    return erro("Erro ao consultar histórico de movimentações.", 500);
  }
}
