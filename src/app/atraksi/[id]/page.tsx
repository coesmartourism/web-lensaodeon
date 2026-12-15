"use client";

import { use, useState, useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  MapPin,
  Clock,
  Banknote,
  Compass,
  Box,
  ArrowRight,
  ChevronRight,
  Footprints,
  Navigation,
  BookOpen,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import FadeIn from "@/components/FadeIn";
import { createClient } from "@/lib/supabase";

function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): string {
  const R = 6371e3;
  const φ1 = (lat1 * Math.PI) / 180;
  const φ2 = (lat2 * Math.PI) / 180;
  const Δφ = ((lat2 - lat1) * Math.PI) / 180;
  const Δλ = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
    Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return distance < 1000
    ? `${Math.round(distance)} m`
    : `${(distance / 1000).toFixed(1)} km`;
}

interface AttractionDetail {
  slug: string;
  title: string;
  tagline: string;
  image: string;
  imageCaption: string;
  topBadgeText: string;
  lat: number;
  lng: number;
  mapsUrl: string;
  address: string;
  operationalHoursText: string;
  openTime: string;
  closeTime: string;
  ticketMain: string;
  ticketSub: string;
  ticketBadge: string;
  historyTitle: string;
  historyParagraphs: string[];
  quote: string;
  hasTour360: boolean;
  tour360Image: string;
  hasModel3d: boolean;
  model3dImage: string;
}

const uiText = {
  ID: {
    authenticLabel: "SUASANA AUTENTIK",
    locationStatus: "STATUS KEDEKATAN LOKASI",
    fromYourPos: "dari posisi Anda saat ini",
    calculating: "Menghitung jarak...",
    getDirections: "Pandu Rute",
    fullAddress: "ALAMAT LENGKAP",
    showMap: "Buka Google Maps",
    opHours: "JAM OPERASIONAL",
    openDaily: "Buka Setiap Hari",
    openToday: "Sedang Beroperasi Hari Ini",
    closedNow: "Tutup (Di Luar Jam Buka)",
    ticketPrice: "TIKET / KISARAN HARGA",
    heritageLabel: "JEJAK WARISAN",
    digitalAccess: "AKSES DIGITAL",
    tour360Title: "TUR VIRTUAL 360°",
    tour360Desc: "Jelajahi setiap sudut lokasi secara imersif dari perangkat Anda.",
    startTour: "Mulai Tur Sekarang",
    model3dTitle: "LIHAT MODEL 3D",
    model3dDesc: "Lihat detail arsitektur bangunan melalui model 3D interaktif.",
    view3d: "Lihat Detail 3D",
  },
  EN: {
    authenticLabel: "AUTHENTIC ATMOSPHERE",
    locationStatus: "LOCATION PROXIMITY STATUS",
    fromYourPos: "from your current position",
    calculating: "Calculating distance...",
    getDirections: "Get Directions",
    fullAddress: "FULL ADDRESS",
    showMap: "Open Google Maps",
    opHours: "OPERATING HOURS",
    openDaily: "Open Daily",
    openToday: "Open Today",
    closedNow: "Closed Now",
    ticketPrice: "TICKET / PRICE RANGE",
    heritageLabel: "HERITAGE TRACES",
    digitalAccess: "DIGITAL ACCESS",
    tour360Title: "360° VIRTUAL TOUR",
    tour360Desc: "Explore every corner interactively from your device.",
    startTour: "Start Tour Now",
    model3dTitle: "VIEW 3D MODEL",
    model3dDesc: "View detailed building architecture through 3D models.",
    view3d: "View 3D Details",
  },
};

export default function AtraksiDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { language } = useLanguage();
  const lang = (language === "EN" ? "EN" : "ID") as "ID" | "EN";
  const t = uiText[lang];

  const supabase = useMemo(() => createClient(), []);
  const [data, setData] = useState<AttractionDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFoundState, setNotFoundState] = useState(false);
  const [isOpenNow, setIsOpenNow] = useState<boolean | null>(null);
  const [realDistance, setRealDistance] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    const loadDetail = async () => {
      let { data: row, error } = await supabase
        .from("attractions")
        .select("*, scenes(id, panorama_url, is_default)")
        .eq("slug", id)
        .maybeSingle();

      if (!row) {
        const resById = await supabase
          .from("attractions")
          .select("*, scenes(id, panorama_url, is_default)")
          .eq("id", id)
          .maybeSingle();
        row = resById.data;
        error = resById.error;
      }

      if (!isMounted) return;

      if (error || !row) {
        setNotFoundState(true);
        setLoading(false);
        return;
      }

      const dbScenes = Array.isArray(row.scenes)
        ? row.scenes.filter((s: any) => Boolean(s.panorama_url))
        : [];
      const defaultScene = dbScenes.find((s: any) => s.is_default) || dbScenes[0];

      const hoursText = row.operational_hours || "07.00 - 20.00";
      const hoursMatch = String(hoursText).match(
        /(\d{1,2})[.:](\d{2})\s*-\s*(\d{1,2})[.:](\d{2})/
      );
      const parsedOpen = hoursMatch
        ? `${hoursMatch[1].padStart(2, "0")}:${hoursMatch[2]}`
        : "08:00";
      const parsedClose = hoursMatch
        ? `${hoursMatch[3].padStart(2, "0")}:${hoursMatch[4]}`
        : "20:00";

      const rawDesc =
        lang === "EN" ? row.description_en || row.description_id : row.description_id;
      const paragraphs = String(rawDesc || "")
        .split(/\n+/)
        .map((p: string) => p.trim())
        .filter(Boolean);

      const isCulinary = row.category === "culinary";
      const title = lang === "EN" ? row.name_en || row.name_id : row.name_id;
      const rawTicket =
        (lang === "EN" ? row.ticket_info_en || row.ticket_info_id : row.ticket_info_id) ||
        "";

      const isFree = !rawTicket || /gratis|free|bebas/i.test(rawTicket);

      setData({
        slug: row.slug || id,
        title,
        tagline:
          (lang === "EN"
            ? row.card_description_en || row.map_description_en || row.card_description_id
            : row.card_description_id || row.map_description_id) ||
          (lang === "EN"
            ? "A serene cultural destination in Odeon Kampoeng Naga, offering visitors a closer look at tradition, spiritual values, and harmonious community life."
            : "Destinasi yang menghadirkan suasana tenang dan penuh nilai budaya di kawasan Odeon Kampoeng Naga. Tempat ini menjadi ruang bagi pengunjung untuk mengenal lebih dekat keberagaman tradisi, nilai spiritual, serta kehidupan masyarakat yang hidup berdampingan dalam harmoni."),
        image: row.thumbnail_url || "/bckodeon2.png",
        imageCaption:
          (lang === "EN"
            ? row.image_caption_en || row.image_caption_id
            : row.image_caption_id) || title,
        topBadgeText:
          (lang === "EN" ? row.top_badge_en || row.top_badge_id : row.top_badge_id) ||
          (isCulinary ? "AUTHENTIC CULINARY HERITAGE" : "HERITAGE LANDMARK"),
        lat: Number(row.lat) || -6.92185,
        lng: Number(row.lng) || 106.9235,
        mapsUrl:
          row.gmaps_url ||
          `https://www.google.com/maps/search/?api=1&query=${row.lat},${row.lng}`,
        address:
          row.address ||
          "Jl. Pajagalan, Nyomplong, Kec. Warudoyong, Kota Sukabumi, Jawa Barat 43131",
        operationalHoursText: hoursText,
        openTime: parsedOpen,
        closeTime: parsedClose,
        ticketMain:
          rawTicket ||
          (lang === "EN"
            ? "Free Admission (F&B Pay-as-you-order)"
            : "Bebas Masuk (F&B Pay-as-you-order)"),
        ticketSub: isFree
          ? lang === "EN"
            ? "No entrance fee required"
            : "Tidak dipungut Biaya"
          : lang === "EN"
          ? "Pay according to your order / ticket"
          : "Sesuai ketentuan lokasi",
        ticketBadge: isFree ? "GRATIS" : "",
        historyTitle:
          lang === "EN"
            ? `Brief History & Philosophy of ${title}`
            : `Sejarah Singkat & Filosofi ${title}`,
        historyParagraphs: paragraphs,
        quote:
          (lang === "EN" ? row.quote_en || row.quote_id : row.quote_id) ||
          (lang === "EN"
            ? "Tracing history, celebrating diversity."
            : "Menelusuri sejarah, merayakan keberagaman."),
        hasTour360: dbScenes.length > 0,
        tour360Image: defaultScene?.panorama_url || row.thumbnail_url || "/bckodeon.png",
        hasModel3d: Boolean(row.model_3d_url),
        model3dImage: row.thumbnail_url || "/bckodeon2.png",
      });

      setLoading(false);
    };

    loadDetail();
    return () => {
      isMounted = false;
    };
  }, [id, lang, supabase]);

  useEffect(() => {
    if (!data) return;

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setRealDistance(
            calculateDistance(pos.coords.latitude, pos.coords.longitude, data.lat, data.lng)
          );
        },
        () => setRealDistance("50 m"),
        { enableHighAccuracy: true, timeout: 5000 }
      );
    } else {
      setRealDistance("50 m");
    }
  }, [data]);

  useEffect(() => {
    if (!data) return;

    const checkOperatingStatus = () => {
      const now = new Date();
      const currentMinutes = now.getHours() * 60 + now.getMinutes();
      const [openH, openM] = data.openTime.split(":").map(Number);
      const [closeH, closeM] = data.closeTime.split(":").map(Number);
      setIsOpenNow(
        currentMinutes >= openH * 60 + openM && currentMinutes <= closeH * 60 + closeM
      );
    };

    checkOperatingStatus();
    const interval = setInterval(checkOperatingStatus, 60000);
    return () => clearInterval(interval);
  }, [data]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FAF8F5] dark:bg-[#12100E] pt-28 pb-20 px-4 flex items-center justify-center">
        <p className="text-sm text-stone-500 dark:text-stone-400">Memuat detail destinasi...</p>
      </main>
    );
  }

  if (notFoundState || !data) {
    notFound();
  }

  const hasDigitalAccess = data.hasTour360 || data.hasModel3d;

  return (
    <main className="min-h-screen bg-[#FAF8F5] dark:bg-[#12100E] pt-28 pb-24 px-4 sm:px-6 lg:px-8 transition-colors">
      <div className="max-w-[940px] mx-auto space-y-6">
        {/* 1. HEADER JUDUL (RATA KIRI) */}
        <section className="space-y-2.5 text-left">
          <FadeIn direction="down" delay={0.1}>
            <h1 className="font-serif text-3xl sm:text-[42px] font-bold text-[#1F1B18] dark:text-[#EBE0DB] leading-tight">
              {data.title}
            </h1>
          </FadeIn>
          <FadeIn direction="up" delay={0.15}>
            <p className="text-stone-600 dark:text-stone-400 text-xs sm:text-sm leading-relaxed">
              {data.tagline}
            </p>
          </FadeIn>
        </section>

        {/* 2. HERO IMAGE (940 x 420) */}
        <FadeIn direction="up" delay={0.2}>
          <div className="relative w-full h-[320px] sm:h-[420px] rounded-3xl overflow-hidden shadow-lg group border border-stone-200/80 dark:border-white/15">
            <Image
              src={data.image}
              alt={data.title}
              fill
              sizes="(max-width: 940px) 100vw, 940px"
              className="object-cover object-center transition-transform duration-700 group-hover:scale-105"
              priority
            />

            {/* LINEAR GRADIENT OVERLAY SESUAI FIGMA (#3E030B 80% -> 20% -> 0%) */}
            <div
              className="absolute inset-0 pointer-events-none"
              style={{
                background:
                  "linear-gradient(0deg, rgba(62, 3, 11, 0.82) 0%, rgba(62, 3, 11, 0.22) 50%, rgba(62, 3, 11, 0) 100%)",
              }}
            />

            {/* BADGE KIRI ATAS */}
            <div className="absolute top-4 left-4 sm:top-5 sm:left-5 flex items-center gap-1.5 bg-[#3E030B]/90 backdrop-blur-md text-[#FFDDB0] text-[10px] sm:text-[11px] font-bold px-3.5 py-1.5 rounded-full border border-[#FFDDB0]/25 shadow-md tracking-wider uppercase">
              <MapPin className="w-3.5 h-3.5 text-[#FFDDB0] shrink-0" />
              <span>{data.topBadgeText}</span>
            </div>

            {/* CAPTION KIRI BAWAH */}
            <div className="absolute bottom-6 left-6 right-6 text-white space-y-1">
              <span className="text-[10px] font-bold tracking-widest uppercase text-[#FFDDB0] block">
                {t.authenticLabel}
              </span>
              <p className="font-serif text-lg sm:text-2xl font-bold text-white drop-shadow">
                {data.imageCaption}
              </p>
            </div>
          </div>
        </FadeIn>

        {/* 3. BANNER STATUS KEDEKATAN LOKASI (GRADIENT #3E030B -> #5B181E -> #3E030B) */}
        <FadeIn direction="up" delay={0.25}>
          <div
            className="bg-[#3E030B] bg-gradient-to-r from-[#3E030B] via-[#5B181E] to-[#3E030B] rounded-2xl px-5 py-5 sm:px-6 sm:min-h-[96px] flex flex-col sm:flex-row items-center justify-between gap-4 shadow-md border border-[#5B181E]"
            style={{
              backgroundColor: "#3E030B",
              backgroundImage:
                "linear-gradient(90deg, #3E030B 0%, #5B181E 50%, #3E030B 100%)",
            }}
          >
            <div className="flex items-center gap-4 w-full sm:w-auto">
              <div
                className="w-11 h-11 bg-[#FFD08A] rounded-xl flex items-center justify-center text-[#79571D] shrink-0 shadow-sm"
                style={{ backgroundColor: "#FFD08A" }}
              >
                <Footprints className="w-5 h-5" />
              </div>
              <div>
                <span
                  className="text-[10px] uppercase font-bold tracking-wider block"
                  style={{ color: "#FFDDB0" }}
                >
                  {t.locationStatus}
                </span>
                <p
                  className="font-serif text-base sm:text-lg font-bold leading-snug"
                  style={{ color: "#FFFFFF" }}
                >
                  {realDistance ? (
                    <>
                      <span>{realDistance}</span>{" "}
                      <span className="font-serif font-medium text-sm sm:text-base">
                        {t.fromYourPos}
                      </span>
                    </>
                  ) : (
                    t.calculating
                  )}
                </p>
              </div>
            </div>

            <a
              href={data.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#FFD08A] hover:bg-[#ffda9e] text-[#79571D] font-bold px-5 py-2.5 rounded-xl text-xs shadow transition-colors shrink-0"
              style={{ backgroundColor: "#FFD08A", color: "#79571D" }}
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>{t.getDirections}</span>
            </a>
          </div>
        </FadeIn>

        {/* 4. 3 CARD INFORMASI */}
        <FadeIn direction="up" delay={0.3}>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {/* CARD 1: ALAMAT LENGKAP */}
            <div className="bg-white dark:bg-[#1C1917] p-5 rounded-2xl border border-stone-200/80 dark:border-white/15 shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#3E030B]/10 dark:bg-amber-500/15 text-[#3E030B] dark:text-[#FFD08A] flex items-center justify-center shrink-0">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900/75 dark:text-[#FFD08A]/80 block">
                      {t.fullAddress}
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-[#1F1B18] dark:text-stone-100 leading-snug">
                      {data.title}
                    </p>
                  </div>
                </div>
                <p className="text-xs text-stone-700 dark:text-stone-300 leading-relaxed">
                  {data.address}
                </p>
              </div>

              <a
                href={data.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-bold text-[#3E030B] dark:text-[#FFD08A] hover:underline inline-flex items-center gap-1 pt-1"
              >
                <span>{t.showMap}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </a>
            </div>

            {/* CARD 2: JAM OPERASIONAL */}
            <div className="bg-white dark:bg-[#1C1917] p-5 rounded-2xl border border-stone-200/80 dark:border-white/15 shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#3E030B]/10 dark:bg-amber-500/15 text-[#3E030B] dark:text-[#FFD08A] flex items-center justify-center shrink-0">
                    <Clock className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900/75 dark:text-[#FFD08A]/80 block">
                      {t.opHours}
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-[#1F1B18] dark:text-stone-100 leading-snug">
                      {t.openDaily}
                    </p>
                  </div>
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-bold text-[#1F1B18] dark:text-stone-100">
                    {data.operationalHoursText}
                  </p>
                  <p className="text-xs text-stone-600 dark:text-stone-400">
                    {data.imageCaption}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-stone-100 dark:border-white/10 flex items-center gap-2 text-xs font-bold">
                {isOpenNow === true ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-emerald-600 shrink-0" />
                    <span className="text-amber-900 dark:text-emerald-400">{t.openToday}</span>
                  </>
                ) : isOpenNow === false ? (
                  <>
                    <span className="w-2 h-2 rounded-full bg-rose-600 shrink-0" />
                    <span className="text-rose-700 dark:text-rose-400">{t.closedNow}</span>
                  </>
                ) : (
                  <span className="text-stone-400">...</span>
                )}
              </div>
            </div>

            {/* CARD 3: TIKET / KISARAN HARGA */}
            <div className="bg-white dark:bg-[#1C1917] p-5 rounded-2xl border border-stone-200/80 dark:border-white/15 shadow-sm flex flex-col justify-between space-y-4">
              <div className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#3E030B]/10 dark:bg-amber-500/15 text-[#3E030B] dark:text-[#FFD08A] flex items-center justify-center shrink-0">
                    <Banknote className="w-4 h-4" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-amber-900/75 dark:text-[#FFD08A]/80 block">
                      {t.ticketPrice}
                    </span>
                    <p className="text-xs sm:text-sm font-bold text-[#1F1B18] dark:text-stone-100 leading-snug">
                      {data.ticketMain}
                    </p>
                  </div>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-bold text-stone-800 dark:text-stone-200">
                    {data.ticketSub}
                  </p>
                  <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed">
                    {data.imageCaption}
                  </p>
                </div>
              </div>

              {data.ticketBadge && (
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-stone-600 dark:text-stone-400">
                    {data.ticketBadge}
                  </span>
                </div>
              )}
            </div>
          </div>
        </FadeIn>

        {/* 5. SECTION SEJARAH (2 COLS) & AKSES DIGITAL (1 COL) */}
        <div
          className={`grid grid-cols-1 ${
            hasDigitalAccess ? "lg:grid-cols-3" : ""
          } gap-7 items-start pt-2`}
        >
          {/* KIRI: SEJARAH SINGKAT & FILOSOFI */}
          <div className={hasDigitalAccess ? "lg:col-span-2" : ""}>
            <FadeIn direction="up" delay={0.35}>
              <div className="bg-white dark:bg-[#1C1917] p-6 sm:p-9 rounded-3xl border border-stone-200/80 dark:border-white/15 shadow-sm space-y-5">
                <div className="flex items-center gap-2 text-[#3E030B] dark:text-[#FFD08A]">
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span className="text-[11px] uppercase tracking-wider font-bold text-amber-900/80 dark:text-[#FFD08A]">
                    {t.heritageLabel}
                  </span>
                </div>

                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F1B18] dark:text-stone-100 leading-snug">
                  {data.historyTitle}
                </h2>

                <div className="space-y-4 text-xs sm:text-sm text-stone-700 dark:text-stone-300 leading-relaxed">
                  {data.historyParagraphs.map((paragraph, index) => (
                    <p key={index}>{paragraph}</p>
                  ))}
                </div>

                {/* BLOCKQUOTE SESUAI FIGMA (#FCF1EC, stroke kiri 4px #3E030B, radius 12px) */}
                {data.quote && (
                  <div className="pt-2">
                    <blockquote className="italic font-serif text-xs sm:text-sm text-[#1F1B18] dark:text-stone-200 bg-[#FCF1EC] dark:bg-[#2B1518] border-l-4 border-[#3E030B] dark:border-[#FFD08A] px-4 py-3.5 rounded-r-xl">
                      &ldquo;{data.quote}&rdquo;
                    </blockquote>
                  </div>
                )}
              </div>
            </FadeIn>
          </div>

          {/* KANAN: AKSES DIGITAL */}
          {hasDigitalAccess && (
            <div>
              <FadeIn direction="up" delay={0.4}>
                <div className="space-y-4">
                  {/* HEADING AKSES DIGITAL: BOLD & LEBIH BESAR SESUAI GAMBAR */}
                  <h3 className="text-sm sm:text-base font-extrabold uppercase tracking-wider text-[#1F1B18] dark:text-stone-100 px-1">
                    {t.digitalAccess}
                  </h3>

                  {/* CARD 1: TUR VIRTUAL 360° (LINGKARAN EMAS #C59A3F 90% 40x40px) */}
                  {data.hasTour360 && (
                    <Link
                      href={`/atraksi/${data.slug}/360`}
                      className="group block bg-white dark:bg-[#1C1917] rounded-2xl overflow-hidden border border-stone-200/90 dark:border-white/15 shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer"
                    >
                      <div className="relative w-full h-36 overflow-hidden bg-stone-200 dark:bg-stone-800">
                        <Image
                          src={data.tour360Image}
                          alt={t.tour360Title}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-black/20" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-10 h-10 rounded-full bg-[#C59A3F]/90 text-white flex items-center justify-center shadow-md border border-white/30 group-hover:scale-110 transition-transform">
                            <Compass className="w-5 h-5" />
                          </div>
                        </div>
                      </div>

                      <div className="p-4 space-y-3">
                        <div className="space-y-1">
                          <h4 className="font-sans font-bold text-xs text-[#1F1B18] dark:text-stone-100 uppercase tracking-wide group-hover:text-[#3E030B] dark:group-hover:text-[#FFD08A] transition-colors">
                            {t.tour360Title}
                          </h4>
                          <p className="text-[11px] text-stone-600 dark:text-stone-400 leading-relaxed">
                            {t.tour360Desc}
                          </p>
                        </div>

                        <div className="w-full inline-flex items-center justify-center gap-1.5 bg-white dark:bg-stone-800 text-[#1F1B18] dark:text-stone-100 border border-stone-300 dark:border-white/20 group-hover:bg-[#3E030B] group-hover:text-white dark:group-hover:bg-[#FFD08A] dark:group-hover:text-[#3E030B] group-hover:border-[#3E030B] text-xs font-bold py-2.5 px-4 rounded-xl transition-all">
                          <span>{t.startTour}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    </Link>
                  )}

                  {/* CARD 2: LIHAT MODEL 3D (LINGKARAN MERAH #8E2828 90% 40x40px) */}
                  {data.hasModel3d && (
                    <Link
                      href={`/atraksi/${data.slug}/3d`}
                      className="group block bg-white dark:bg-[#1C1917] rounded-2xl overflow-hidden border border-stone-200/90 dark:border-white/15 shadow-sm hover:shadow-lg transition-all duration-300 cursor-pointer"
                    >
                      <div className="relative w-full h-36 overflow-hidden bg-stone-200 dark:bg-stone-800">
                        <Image
                          src={data.model3dImage}
                          alt={t.model3dTitle}
                          fill
                          sizes="(max-width: 768px) 100vw, 33vw"
                          className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute inset-0 bg-black/20" />
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="w-10 h-10 rounded-full bg-[#8E2828]/90 text-white flex items-center justify-center shadow-md border border-white/30 group-hover:scale-110 transition-transform">
                            <Box className="w-5 h-5 stroke-[2]" />
                          </div>
                        </div>
                      </div>

                      <div className="p-4 space-y-3">
                        <div className="space-y-1">
                          <h4 className="font-sans font-bold text-xs text-[#1F1B18] dark:text-stone-100 uppercase tracking-wide group-hover:text-[#3E030B] dark:group-hover:text-[#FFD08A] transition-colors">
                            {t.model3dTitle}
                          </h4>
                          <p className="text-[11px] text-stone-600 dark:text-stone-400 leading-relaxed">
                            {t.model3dDesc}
                          </p>
                        </div>

                        <div className="w-full inline-flex items-center justify-center gap-1.5 bg-white dark:bg-stone-800 text-[#1F1B18] dark:text-stone-100 border border-stone-300 dark:border-white/20 group-hover:bg-[#3E030B] group-hover:text-white dark:group-hover:bg-[#FFD08A] dark:group-hover:text-[#3E030B] group-hover:border-[#3E030B] text-xs font-bold py-2.5 px-4 rounded-xl transition-all">
                          <span>{t.view3d}</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </div>
                      </div>
                    </Link>
                  )}
                </div>
              </FadeIn>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}