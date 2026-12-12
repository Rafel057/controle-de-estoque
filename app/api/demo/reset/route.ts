import { NextResponse } from "next/server";
import { resetarDemonstracao } from "@/lib/estoque-store";
import { erro } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST() {
  const ok = resetarDemonstracao();
  if (!ok) {
    return erro("Reset disponível apenas no modo demonstração local.", 403);
  }
  return NextResponse.json({ ok: true });
}
