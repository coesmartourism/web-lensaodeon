"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Info, Layers } from "lucide-react";
import OdeonMapWrapper from "../components/map/OdeonMapWrapper";
import { useLanguage } from "../context/LanguageContext";
import FadeIn from "../components/FadeIn";

const content = {
  ID: {
    heroTitle1: "Selamat Datang Di",
    heroTitle2: "Lensa Odeon Kampoeng Naga",
    heroDesc:
      "Jelajahi warisan budaya dan berbagai destinasi Odeon Kampoeng Naga melalui tur virtual 360°, model 3D, dan atraksi menarik.",
    guideTitle: "Panduan Penggunaan Website",
    guideDesc:
      "Jelajahi Odeon Kampoeng Naga melalui berbagai fitur interaktif yang tersedia di website. Temukan pengalaman wisata yang lebih menarik dengan menjelajahi kawasan, mengenal bangunan bersejarah, dan menikmati berbagai atraksi secara digital.",
    guideList: [
      {
        title: "Tur Virtual 360°",
        desc: "Jelajahi kawasan Odeon Kampoeng Naga secara lebih nyata melalui tampilan 360°. Arahkan pandangan ke berbagai sisi untuk melihat suasana dan sudut kawasan seolah-olah sedang berada langsung di lokasi.",
      },
      {
        title: "Model 3D",
        desc: "Kenali berbagai bangunan dan objek menarik melalui model 3D interaktif. Putar dan perbesar tampilan untuk melihat bentuk serta detail bangunan dari berbagai sudut secara lebih dekat.",
      },
      {
        title: "Atraksi",
        desc: "Temukan berbagai atraksi budaya dan aktivitas menarik yang ada di kawasan Odeon Kampoeng Naga. Pilih atraksi untuk mengetahui informasi lebih lanjut dan mengenal pengalaman wisata yang ditawarkan.",
      },
    ],
    exploreLabel: "Jelajahi Atraksi",
    cardTitle: "Atraksi Budaya",
    cardDesc:
      "Temukan ragam pertunjukan seni tradisional, atraksi budaya, dan pengalaman wisata khas Odeon Kampoeng Naga.",
    cardButton: "Lihat Semua Atraksi",
    locationLabel: "Akses & Panduan",
    locationTitle: "Lokasi Kawasan",
    locationDesc:
      "Kunjungi dan jelajahi langsung keindahan kawasan pecinan Odeon Kampoeng Naga Kota Sukabumi.",
  },
  EN: {
    heroTitle1: "Welcome To",
    heroTitle2: "Lensa Odeon Kampoeng Naga",
    heroDesc:
      "Explore the cultural heritage and various destinations of Odeon Kampoeng Naga through 360° virtual tours, 3D models, and engaging attractions.",
    guideTitle: "Website Usage Guide",
    guideDesc:
      "Explore Odeon Kampoeng Naga through various interactive features available on the website. Discover a more engaging tourism experience by exploring the area, learning about historic buildings, and enjoying various attractions digitally.",
    guideList: [
      {
        title: "360° Virtual Tour",
        desc: "Explore the Odeon Kampoeng Naga area more realistically through a 360° view. Look around in every direction to see the atmosphere and corners of the area as if you were there in person.",
      },
      {
        title: "3D Model",
        desc: "Get to know various buildings and interesting objects through interactive 3D models. Rotate and zoom in to see the shape and details of the buildings from different angles up close.",
      },
      {
        title: "Attractions",
        desc: "Discover various cultural attractions and interesting activities in the Odeon Kampoeng Naga area. Select an attraction to learn more and explore the tourism experiences offered.",
      },
    ],
    exploreLabel: "Explore Attractions",
    cardTitle: "Cultural Attractions",
    cardDesc:
      "Discover a variety of traditional art performances, cultural attractions, and unique tourism experiences at Odeon Kampoeng Naga.",
    cardButton: "View All Attractions",
    locationLabel: "Access & Guide",
    locationTitle: "Area Location",
    locationDesc:
      "Visit and explore firsthand the beauty of the Odeon Kampoeng Naga Chinatown area in Sukabumi City.",
  },
} as const;

type Language = keyof typeof content;

export default function HomePage() {
  const { language } = useLanguage();
  const currentLang = (language as Language) in content ? (language as Language) : "ID";
  const t = content[currentLang];

  return (
    <main className="min-h-screen overflow-x-hidden bg-[#FAF7F2] dark:bg-[#12100E] transition-colors duration-300">
      {/* SECTION 1: HERO */}
      <section className="relative text-white pt-36 md:pt-48 lg:pt-58 pb-20 px-4 sm:px-6 lg:px-8 overflow-hidden min-h-[600px] md:min-h-[760px] lg:min-h-[800px] flex items-start justify-center bg-[#3B0A0D]">
        {/* Gambar Latar Utama: object-bottom agar pintu masuk wihara & atap naga tampil utuh tanpa terpotong */}
        <Image
          src="/bckhero.png"
          alt="Latar Belakang Odeon Kampoeng Naga"
          fill
          sizes="100vw"
          className="object-cover object-bottom"
          priority
        />

        {/* Overlay Radial Gradient Sesuai Spek Figma (#821414 78% -> #46080C 90% -> #260406 98% @ 90% opacity) */}
        <div
          className="absolute inset-0"
          style={{
            background:
              "radial-gradient(ellipse 65% 65% at 50% 48%, rgba(130, 20, 20, 0.68) 0%, rgba(70, 8, 12, 0.84) 65%, rgba(38, 4, 6, 0.94) 100%)",
          }}
        />

        {/* Penyesuaian lembut khusus Dark Mode */}
        <div className="absolute inset-0 bg-transparent dark:bg-black/20 transition-colors duration-300" />

        {/* Konten Tengah Hero */}
        <div className="relative z-10 max-w-5xl mx-auto text-center space-y-4">
          <FadeIn direction="up" delay={0.15}>
            <h1 className="font-serif text-4xl sm:text-6xl md:text-[72px] leading-[1.08] md:leading-[72px] tracking-[-1.8px] drop-shadow-md">
              <span className="block font-bold text-white">{t.heroTitle1}</span>
              <span className="block italic font-normal text-[#E5B869] mt-1 md:mt-1.5">
                {t.heroTitle2}
              </span>
            </h1>
          </FadeIn>

          <FadeIn direction="up" delay={0.3}>
            <p className="font-sans text-sm sm:text-base md:text-[18px] font-normal leading-relaxed md:leading-[28px] tracking-[0px] text-[#E7E5E4] max-w-[595px] mx-auto drop-shadow-sm pt-2">
              {t.heroDesc}
            </p>
          </FadeIn>
        </div>

        {/* Efek Pudar Tipis di Bibir Paling Bawah Menyatu ke Section Berikutnya */}
        <div className="pointer-events-none absolute bottom-0 left-0 right-0 h-10 sm:h-12 bg-gradient-to-t from-[#FAF7F2] via-[#FAF7F2]/60 to-transparent dark:from-[#12100E] dark:via-[#12100E]/70 dark:to-transparent z-10" />
      </section>

      {/* SECTION 2: PANDUAN & BANNER ATRAKSI */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 md:py-16">
        {/* Header Panduan Full Width dengan Garis Panjang di Bawahnya Sesuai Figma */}
        <FadeIn direction="up" delay={0.05}>
          <div className="flex items-center gap-3 pb-4 mb-7 border-b border-stone-200/90 dark:border-white/25">
            <div className="w-8 h-8 rounded-full bg-[#6E2020]/10 dark:bg-white/10 border border-[#6E2020]/20 dark:border-white/25 flex items-center justify-center text-[#6E2020] dark:text-[#E5B869] shrink-0">
              <Info className="w-4 h-4" />
            </div>
            <h2 className="font-serif text-2xl md:text-[30px] font-bold leading-tight md:leading-[36px] tracking-[-0.75px] text-[#6E2020] dark:text-[#E5B869]">
              {t.guideTitle}
            </h2>
          </div>
        </FadeIn>

        {/* Grid Konten di Bawah Garis Panjang */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
          {/* Kolom Kiri: Card Isi Panduan */}
          <div className="lg:col-span-2 flex flex-col">
            <FadeIn direction="up" delay={0.15} className="flex flex-col h-full">
              <div className="bg-white dark:bg-[#1C1917] rounded-2xl p-6 md:p-8 shadow-sm border border-stone-200/80 dark:border-white/25 space-y-5 flex flex-col justify-center flex-1 transition-colors">
                <p className="font-sans text-sm md:text-[15.5px] font-normal leading-relaxed md:leading-[25.2px] text-[#6B6860] dark:text-stone-300">
                  {t.guideDesc}
                </p>

                <ul className="space-y-4 font-sans text-sm md:text-[15.5px] font-normal leading-relaxed md:leading-[25.2px] text-[#6B6860] dark:text-stone-300 pl-1">
                  {t.guideList.map((item) => (
                    <li key={item.title} className="flex items-start gap-3">
                      <span className="mt-2.5 w-1.5 h-1.5 rounded-full bg-[#6E2020] dark:bg-[#E5B869] shrink-0" />
                      <span>
                        <strong className="font-semibold text-[#1C1917] dark:text-white">
                          {item.title}
                        </strong>{" "}
                        — {item.desc}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            </FadeIn>
          </div>

          {/* Kolom Kanan: Label "JELAJAHI ATRAKSI" di Atas Card Atraksi Budaya */}
          <div className="lg:col-span-1 flex flex-col">
            <FadeIn direction="up" delay={0.25} className="flex flex-col h-full">
              <span className="block text-xs tracking-wider uppercase text-[#1C1917] dark:text-stone-200 font-bold mb-3 px-0.5">
                {t.exploreLabel}
              </span>

              <Link
                href="/atraksi"
                className="group block bg-white dark:bg-[#1C1917] rounded-2xl overflow-hidden border border-stone-200/80 dark:border-white/25 shadow-sm hover:shadow-lg dark:hover:border-white/50 transition-all duration-300 flex flex-col justify-between flex-1 cursor-pointer"
              >
                <div>
                  <div className="relative w-full h-48 sm:h-52 overflow-hidden bg-stone-100 dark:bg-stone-800 border-b border-stone-200/60 dark:border-white/20">
                    <Image
                      src="/bckodeon.png"
                      alt={t.cardTitle}
                      fill
                      sizes="(max-width: 768px) 100vw, 33vw"
                      className="object-cover object-center group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 bg-[#580A14]/35 mix-blend-multiply" />
                    <div className="absolute inset-0 bg-black/20" />

                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-12 h-12 rounded-full bg-orange-500 text-white flex items-center justify-center shadow-lg border border-white/40 backdrop-blur-sm animate-float group-hover:scale-110 transition-transform duration-300">
                        <Layers className="w-6 h-6" />
                      </div>
                    </div>
                  </div>

                  <div className="p-5 space-y-2">
                    <h3 className="font-serif font-bold text-lg text-[#1C1917] dark:text-white tracking-wide uppercase group-hover:text-[#6E2020] dark:group-hover:text-[#E5B869] transition-colors">
                      {t.cardTitle}
                    </h3>
                    <p className="font-sans text-xs sm:text-[13px] text-[#6B6860] dark:text-stone-300 leading-relaxed">
                      {t.cardDesc}
                    </p>
                  </div>
                </div>

                <div className="p-5 pt-0">
                  <div className="w-full inline-flex items-center justify-center gap-2 text-xs font-semibold text-stone-700 dark:text-white bg-stone-50 dark:bg-stone-800/90 group-hover:bg-[#6E2020] dark:group-hover:bg-[#78121F] group-hover:text-white border border-stone-200 dark:border-white/25 py-2.5 px-4 rounded-xl transition-all duration-200 text-center">
                    <span>{t.cardButton}</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              </Link>
            </FadeIn>
          </div>
        </div>
      </section>

      {/* SECTION 3: LOKASI KAWASAN */}
      <section className="bg-stone-100/70 dark:bg-[#161413] py-16 border-t border-stone-200 dark:border-white/20 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          <FadeIn direction="up" delay={0.1}>
            <div className="text-center space-y-2">
              <span className="text-xs uppercase tracking-widest text-[#6E2020] dark:text-[#E5B869] font-semibold">
                {t.locationLabel}
              </span>
              <h2 className="font-serif text-2xl sm:text-4xl font-bold text-[#1C1917] dark:text-white">
                {t.locationTitle}
              </h2>
              <p className="font-sans text-xs sm:text-sm text-[#6B6860] dark:text-stone-300 max-w-xl mx-auto">
                {t.locationDesc}
              </p>
            </div>
          </FadeIn>

          <FadeIn direction="up" delay={0.25}>
            <div>
              <OdeonMapWrapper />
            </div>
          </FadeIn>
        </div>
      </section>
    </main>
  );
}