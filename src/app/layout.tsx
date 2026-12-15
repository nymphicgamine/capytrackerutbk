import type { Metadata, Viewport } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ui/PixelUI";
import { PixelThemeBackdrop } from "@/components/PixelThemeBackdrop";
import { THEME_INIT_SCRIPT } from "@/lib/theme-config";

export const metadata: Metadata = {
  title: "CAPYTRACKER — Ruang Belajar UTBK-SNBT 2027",
  description:
    "Ekosistem belajar UTBK-SNBT 2027 (7 subtes, 160 soal, 195 menit) bergaya RPG pixel-art yang hangat dan terstruktur.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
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
        <PixelThemeBackdrop />
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}

