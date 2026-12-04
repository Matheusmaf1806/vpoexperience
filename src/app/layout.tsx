import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "VPO Experience · Casas em Orlando", template: "%s · VPO Experience" },
  description: "Casas de temporada em Orlando, escolhidas e acompanhadas pela VPO Experience.",
};

export const viewport: Viewport = { themeColor: "#0B0B0C" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
