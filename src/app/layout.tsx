import type { Metadata, Viewport } from "next";
import { Alegreya_Sans, Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import { cn } from "@/lib/utils";
import { messages } from "@/i18n";
import { ThemeProvider } from "next-themes";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Fichas, recordatorios y pantallas completas: humanista y con trazo
// caligráfico (encaja con el juego) pero legible en tamaños pequeños y curvado.
const tokenFont = Alegreya_Sans({
  variable: "--font-token",
  subsets: ["latin"],
  weight: ["800"],
});

const t = messages();

export const metadata: Metadata = {
  title: t.app.title,
  description: t.app.description,
  applicationName: t.app.title,
  appleWebApp: { capable: true, title: t.app.title, statusBarStyle: "black" },
  icons: {
    icon: "/icons/icon.svg",
    apple: "/icons/apple-touch-icon.png",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: "cover",
  // Color del lienzo en oscuro (--canvas).
  themeColor: "#110f0e",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={cn(
        "h-full antialiased",
        inter.variable,
        geistMono.variable,
        tokenFont.variable,
      )}
    >
      <body className="flex h-full flex-col overflow-hidden">
        {/* Siempre en modo oscuro (no hay ajuste). */}
        <ThemeProvider attribute="class" forcedTheme="dark">
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
