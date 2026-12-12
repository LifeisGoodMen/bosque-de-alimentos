import type { Metadata, Viewport } from "next";
import { Fraunces, Nunito_Sans } from "next/font/google";
import "./globals.css";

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
  icons: { icon: "/logo.svg", shortcut: "/logo.svg", apple: "/logo.svg" },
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
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
