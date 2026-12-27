import type { Metadata, Viewport } from "next";
import { Inter, Instrument_Serif } from "next/font/google";
import "./globals.css";

// Apple devices use their own San Francisco; Inter covers everything else.
const sans = Inter({
  subsets: ["latin", "latin-ext"],
  variable: "--font-inter",
  preload: false,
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
  appleWebApp: { capable: true, title: "Maison", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f2f2f7" },
    { media: "(prefers-color-scheme: dark)", color: "#000000" },
  ],
  colorScheme: "light dark",
  viewportFit: "cover",
};

// Runs before first paint so a chosen theme never flashes the other one.
const THEME_SCRIPT = `try{var t=localStorage.getItem("maison-theme");if(t)document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr" suppressHydrationWarning className={`${sans.variable} ${serif.variable} antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="overflow-x-hidden">{children}</body>
    </html>
  );
}
