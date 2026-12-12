import { NextResponse } from "next/server";

export function erro(mensagem: string, status = 400) {
  return NextResponse.json({ erro: mensagem }, { status });
}

export function ehInteiro(v: unknown): v is number {
  return typeof v === "number" && Number.isInteger(v);
}

export async function lerCorpo(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const corpo = await req.json();
    if (typeof corpo === "object" && corpo !== null && !Array.isArray(corpo)) {
      return corpo as Record<string, unknown>;
    }
    return null;
  } catch {
    return null;
  }
}

export function lerId(texto: string): number | null {
  const id = Number(texto);
  return Number.isInteger(id) && id > 0 ? id : null;
}

export function gerarSkuSugerido(nome: string, categoria: string): string {
  const prefixoCat = (categoria || "PRD")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 3)
    .toUpperCase() || "PRD";
  const prefixoNome = (nome || "ITEM")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(0, 3)
    .toUpperCase() || "ITM";
  const sufixo = Math.floor(100 + Math.random() * 900);
  return `${prefixoCat}-${prefixoNome}-${sufixo}`;
}
