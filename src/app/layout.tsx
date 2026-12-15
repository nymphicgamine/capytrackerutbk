import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ui/PixelUI";

export const metadata: Metadata = {
  title: "CAPYTRACKER — Ruang Belajar UTBK-SNBT 2026",
  description:
    "Ekosistem belajar UTBK-SNBT 2026 bergaya RPG pixel-art yang hangat dan terstruktur.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,600;9..144,700&family=Plus+Jakarta+Sans:wght@400;500;600;700&family=Press+Start+2P&family=VT323&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}

