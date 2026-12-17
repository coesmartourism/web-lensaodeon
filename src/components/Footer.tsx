"use client";

import Link from "next/link";
import { Mail, Phone, ExternalLink } from "lucide-react";
import Image from "next/image";
import { useLanguage } from "../context/LanguageContext";

const content = {
  ID: {
    ctaLabel: "SIAP MENJELAJAHI LEBIH DEKAT?",
    ctaTitle1: "Wisata Digital Interaktif di",
    ctaTitle2: "Kampung Odeon Sukabumi",
    ctaDesc:
      "Pindai kode QR di setiap sudut destinasi atau mulai tur virtual 360° Anda sekarang untuk menemukan kekayaan sejarah dan kuliner legendaris.",
    brandDesc:
      "Kawasan wisata budaya pecinan modern yang memadukan warisan sejarah dan denyut ekonomi lokal Kota Sukabumi.",
    navTitle: "NAVIGASI",
    navHome: "Beranda",
    navAttraction: "Destinasi / Atraksi",
    contactTitle: "KONTAK",
    locationTitle: "LOKASI",
    address:
      "Komplek Ruko Danalaga Square, Jl. Pajagalan, Nyomplong, Kota Sukabumi, Jawa Barat 43131",
    mapsAriaLabel: "Buka lokasi Odeon Kampoeng Naga di Google Maps",
    rights: "All rights reserved.",
    developedBy: "Dikembangkan oleh",
  },
  EN: {
    ctaLabel: "READY TO EXPLORE CLOSER?",
    ctaTitle1: "Interactive Digital Tourism in",
    ctaTitle2: "Kampung Odeon Sukabumi",
    ctaDesc:
      "Scan the QR code at every destination corner or start your 360° virtual tour now to discover a wealth of history and legendary culinary delights.",
    brandDesc:
      "A modern Chinatown cultural tourism area combining historical heritage and the local economic pulse of Sukabumi City.",
    navTitle: "NAVIGATION",
    navHome: "Home",
    navAttraction: "Destinations / Attractions",
    contactTitle: "CONTACT",
    locationTitle: "LOCATION",
    address:
      "Danalaga Square Shophouse Complex, Jl. Pajagalan, Nyomplong, Sukabumi City, West Java 43131",
    mapsAriaLabel: "Open Odeon Kampoeng Naga location in Google Maps",
    rights: "All rights reserved.",
    developedBy: "Developed by",
  },
} as const;

export default function Footer() {
  const { language } = useLanguage();
  const t = content[language as keyof typeof content] ?? content.ID;

  // Konfigurasi Kontak & Lokasi
  const whatsappNumber = "6281234567890";
  const whatsappDisplay = "+62 812-3456-7890";
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=Halo%20Odeon%20Kampoeng%20Naga,%20saya%20ingin%20bertanya%20informasi%20wisata.`;
  const instagramUrl = "https://www.instagram.com/kampoengnagaodeon/";
  const instagramHandle = "@kampoengnagaodeon";
  const emailAddress = "info@odeon.id";
  const googleMapsUrl = "https://maps.app.goo.gl/KwzdYYTGvgw4eEnZ7";
  const coeWebsiteUrl = "https://smartourism.center.telkomuniversity.ac.id/";

  return (
    <footer className="text-white select-none">
      {/* BAGIAN ATAS: CTA BANNER DENGAN RADIAL GRADIENT SPEK FIGMA (#581215 15% -> #35080B 60% -> #170305 100%) */}
      <div
        className="py-20 md:py-24 px-4 sm:px-6 lg:px-8 border-t border-white/15"
        style={{
          background:
            "radial-gradient(ellipse 75% 85% at 50% 45%, #581215 15%, #35080B 60%, #170305 100%)",
        }}
      >
        <div className="max-w-4xl mx-auto text-center">
          <span className="block text-[11px] sm:text-xs tracking-[0.2em] text-[#E5B869] uppercase font-semibold">
            {t.ctaLabel}
          </span>

          <h2 className="font-serif text-3xl sm:text-5xl md:text-[52px] leading-[1.12] tracking-[-1px] mt-3 mb-5">
            <span className="block font-bold text-white">{t.ctaTitle1}</span>
            <span className="block italic font-normal text-[#E5B869] mt-1">
              {t.ctaTitle2}
            </span>
          </h2>

          <p className="font-sans text-xs sm:text-sm md:text-[15px] text-[#D6D3D1] max-w-xl mx-auto leading-relaxed font-normal">
            {t.ctaDesc}
          </p>
        </div>
      </div>

      {/* BAGIAN BAWAH: INFORMASI UTAMA & MINI-MAP GELAP */}
      <div className="bg-[#0F0D0C] pt-14 pb-8 border-t border-white/15">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 text-sm">
          {/* Kolom 1: Brand & 3 Ikon Sosial Media (WhatsApp, Instagram, Email) */}
          <div className="lg:col-span-4 space-y-4">
            <Link href="/" className="inline-flex items-center gap-3 group">
              <Image
                src="/logo-odeon.png"
                alt="Logo Odeon Kampoeng Naga"
                width={40}
                height={40}
                className="w-10 h-10 object-contain group-hover:scale-105 transition-transform"
              />
              <div className="flex flex-col">
                <span className="font-serif font-bold text-lg text-white leading-tight">
                  Odeon
                </span>
                <span className="text-[10px] tracking-[0.18em] uppercase font-semibold text-[#E5B869]">
                  KAMPOENG NAGA
                </span>
              </div>
            </Link>

            <p className="text-xs text-[#A8A29E] leading-relaxed max-w-xs">
              {t.brandDesc}
            </p>

            {/* 3 Tombol Ikon Bulat: WhatsApp, Instagram, Email */}
            <div className="flex items-center gap-2.5 pt-1">
              {/* WhatsApp */}
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="WhatsApp Odeon Kampoeng Naga"
                className="w-8 h-8 rounded-full border border-white/20 bg-white/[0.03] hover:bg-white/10 hover:border-white/40 text-[#D6D3D1] hover:text-white flex items-center justify-center transition-colors"
              >
                <Phone className="w-3.5 h-3.5" />
              </a>

              {/* Instagram */}
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram Odeon Kampoeng Naga"
                className="w-8 h-8 rounded-full border border-white/20 bg-white/[0.03] hover:bg-white/10 hover:border-white/40 text-[#D6D3D1] hover:text-white flex items-center justify-center transition-colors"
              >
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
              </a>

              {/* Email */}
              <a
                href={`mailto:${emailAddress}`}
                aria-label="Email Odeon Kampoeng Naga"
                className="w-8 h-8 rounded-full border border-white/20 bg-white/[0.03] hover:bg-white/10 hover:border-white/40 text-[#D6D3D1] hover:text-white flex items-center justify-center transition-colors"
              >
                <Mail className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Kolom 2: Navigasi */}
          <div className="lg:col-span-2">
            <h3 className="font-semibold text-[#E5B869] uppercase text-[11px] tracking-[0.15em] mb-4">
              {t.navTitle}
            </h3>
            <ul className="space-y-2.5 text-xs text-[#D6D3D1]">
              <li>
                <Link href="/" className="hover:text-[#E5B869] transition-colors">
                  {t.navHome}
                </Link>
              </li>
              <li>
                <Link href="/atraksi" className="hover:text-[#E5B869] transition-colors">
                  {t.navAttraction}
                </Link>
              </li>
            </ul>
          </div>

          {/* Kolom 3: Kontak */}
          <div className="lg:col-span-3">
            <h3 className="font-semibold text-[#E5B869] uppercase text-[11px] tracking-[0.15em] mb-4">
              {t.contactTitle}
            </h3>
            <ul className="space-y-3.5 text-xs">
              {/* WhatsApp */}
              <li className="flex items-start gap-2.5">
                <Phone className="w-3.5 h-3.5 text-[#78716C] mt-0.5 shrink-0" />
                <div>
                  <span className="block text-[9px] uppercase tracking-wider text-[#78716C] font-semibold">
                    WHATSAPP
                  </span>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#E7E5E4] hover:text-[#E5B869] transition-colors"
                  >
                    {whatsappDisplay}
                  </a>
                </div>
              </li>

              {/* Instagram */}
              <li className="flex items-start gap-2.5">
                <svg
                  className="w-3.5 h-3.5 text-[#78716C] fill-current mt-0.5 shrink-0"
                  viewBox="0 0 24 24"
                >
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
                <div>
                  <span className="block text-[9px] uppercase tracking-wider text-[#78716C] font-semibold">
                    INSTAGRAM
                  </span>
                  <a
                    href={instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#E7E5E4] hover:text-[#E5B869] transition-colors"
                  >
                    {instagramHandle}
                  </a>
                </div>
              </li>

              {/* Email */}
              <li className="flex items-start gap-2.5">
                <Mail className="w-3.5 h-3.5 text-[#78716C] mt-0.5 shrink-0" />
                <div>
                  <span className="block text-[9px] uppercase tracking-wider text-[#78716C] font-semibold">
                    EMAIL
                  </span>
                  <a
                    href={`mailto:${emailAddress}`}
                    className="text-[#E7E5E4] hover:text-[#E5B869] transition-colors"
                  >
                    {emailAddress}
                  </a>
                </div>
              </li>
            </ul>
          </div>

          {/* Kolom 4: Lokasi & Mini-Map Gelap Sesuai Desain Figma */}
          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-semibold text-[#E5B869] uppercase text-[11px] tracking-[0.15em]">
              {t.locationTitle}
            </h3>
            <p className="text-xs text-[#A8A29E] leading-relaxed">{t.address}</p>

            {/* Mini-Map Card Gelap yang Dapat Diklik */}
            <a
              href={googleMapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={t.mapsAriaLabel}
              className="group relative block w-full h-28 rounded-xl overflow-hidden border border-white/20 hover:border-[#E5B869]/70 transition-all shadow-inner bg-[#1C222B]"
            >
              <iframe
                title="Peta Lokasi Odeon Kampoeng Naga"
                src="https://maps.google.com/maps?q=-6.92185,106.9235&z=15&output=embed"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                className="w-full h-full border-0 pointer-events-none invert-[90%] hue-rotate-180 contrast-[95%] brightness-[85%] scale-110 group-hover:scale-105 transition-transform duration-300"
              />

              {/* Badge Overlay "Maps" di Kiri Atas Sesuai Figma */}
              <div className="absolute top-2 left-2 bg-white/95 text-[#1C1917] text-[10px] font-semibold px-2 py-0.5 rounded shadow flex items-center gap-1">
                <span>Maps</span>
                <ExternalLink className="w-2.5 h-2.5 text-[#78121F]" />
              </div>
            </a>
          </div>
        </div>

        {/* Copyright Bar */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-12 pt-6 border-t border-white/15 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#78716C]">
          <p>
            © {new Date().getFullYear()} Lensa Odeon Kampoeng Naga. {t.rights}
          </p>
          <p>
            {t.developedBy}{" "}
            <a
              href={coeWebsiteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#E5B869]/90 hover:text-[#E5B869] font-medium transition-colors"
            >
              CoE Smart Tourism & Hospitality
            </a>
            , Telkom University
          </p>
        </div>
      </div>
    </footer>
  );
}