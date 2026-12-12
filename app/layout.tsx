import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geist = Geist({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const geistMono = Geist_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Controle de Estoque — Projeto C",
  description:
    "Painel de controle de estoque com movimentações atômicas, reposição inteligente, histórico auditável e integração com Neon PostgreSQL.",
};

const scriptTemaInicial = `
(function() {
  try {
    var salvo = localStorage.getItem("tema-estoque-v3");
    var tema = salvo === "escuro" ? "escuro" : "claro";
    document.documentElement.dataset.tema = tema;
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${geist.variable} ${geistMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: scriptTemaInicial }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
