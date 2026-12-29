import type { Metadata, Viewport } from "next";
import { Fraunces, Nunito_Sans } from "next/font/google";
import "./globals.css";
import PwaRegister from "@/components/PwaRegister";

// Títulos: serif cálida y orgánica. Texto: sans redondeada, muy legible en pantallas chicas.
const display = Fraunces({
  variable: "--font-fraunces",
  subsets: ["latin"],
  display: "swap",
});

const body = Nunito_Sans({
  variable: "--font-nunito",
  subsets: ["latin"],
  display: "swap",
});

// Token de verificación de Google Search Console (método "Etiqueta HTML").
// Pegá acá el valor del atributo content que te da Search Console.
const GOOGLE_SITE_VERIFICATION = "hN_7InF8ltvGwq5fCzmYF1xxLIz79XYXIDbImtGBtjo";

export const metadata: Metadata = {
  title: {
    default: "Bosque de Alimentos",
    template: "%s · Bosque de Alimentos",
  },
  description: "Mapa, tareas y comentarios de nuestro bosque de alimentos agroecológico.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icons/favicon-32.png", sizes: "32x32", type: "image/png" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    shortcut: "/icons/favicon-32.png",
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    title: "Bosque de Alimentos",
    statusBarStyle: "default",
  },
  ...(GOOGLE_SITE_VERIFICATION
    ? { verification: { google: GOOGLE_SITE_VERIFICATION } }
    : {}),
};

export const viewport: Viewport = {
  themeColor: "#234E36",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${display.variable} ${body.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        {children}
        <PwaRegister />
      </body>
    </html>
  );
}
