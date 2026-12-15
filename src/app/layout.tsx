import type { Metadata } from "next";
import { Playfair_Display, Plus_Jakarta_Sans } from "next/font/google";
import Navbar from "../components/Navbar";
import Footer from "../components/Footer";
import { LanguageProvider } from "../context/LanguageContext";
import { ThemeProvider } from "../context/ThemeContext";
import "./globals.css";

const playfair = Playfair_Display({
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  style: ["normal", "italic"],
  variable: "--font-serif",
  display: "swap",
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Lensa Odeon - Wisata Digital Kampoeng Naga",
  description: "Eksplorasi cagar budaya dan atraksi wisata secara interaktif.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${playfair.variable} ${jakarta.variable}`}
    >
      <body className="font-sans bg-[#FAF7F2] dark:bg-[#12100E] text-stone-900 dark:text-stone-100 antialiased flex flex-col min-h-screen transition-colors duration-300">
        <ThemeProvider>
          <LanguageProvider>
            <Navbar />
            <div className="flex-grow">{children}</div>
            <Footer />
          </LanguageProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}