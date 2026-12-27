import type { Metadata, Viewport } from "next";
import { Doto, Inter, Instrument_Serif } from "next/font/google";
import "./globals.css";

// Apple devices use their own San Francisco; Inter covers everything else.
const sans = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  preload: false,
  display: "swap",
});

// Dot-matrix numerals for every figure worth reading at a glance.
const dot = Doto({
  subsets: ["latin"],
  variable: "--font-doto",
  axes: ["ROND"],
  display: "swap",
});

const serif = Instrument_Serif({
  subsets: ["latin", "latin-ext"],
  variable: "--font-instrument-serif",
  preload: false,
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Maison",
  description: "Görevler, takvim, projeler ve günlük tek yerde.",
  appleWebApp: { capable: true, title: "Maison", statusBarStyle: "black" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#000000",
  colorScheme: "dark",
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr" className={`${sans.variable} ${serif.variable} ${dot.variable} antialiased`}>
      <body className="overflow-x-hidden">{children}</body>
    </html>
  );
}
