"use client";

import React, { use, useState, useEffect, useRef, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Maximize2,
  Minimize2,
  Compass,
  ArrowRight,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  HelpCircle,
  MapPinPlus,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import FadeIn from "@/components/FadeIn";
import { createClient } from "@/lib/supabase";

declare module "react" {
  namespace JSX {
    interface IntrinsicElements {
      "model-viewer": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & {
          src?: string;
          alt?: string;
          poster?: string;
          loading?: string;
          reveal?: string;
          "auto-rotate"?: boolean | string;
          "auto-rotate-delay"?: string | number;
          "camera-controls"?: boolean | string;
          "shadow-intensity"?: string;
          exposure?: string;
          "interaction-prompt"?: string;
          "camera-orbit"?: string;
          "camera-target"?: string;
          "field-of-view"?: string;
          "min-field-of-view"?: string;
          "max-field-of-view"?: string;
        },
        HTMLElement
      >;
    }
  }
}

interface Model3DConfig {
  slug: string;
  name: string;
  badgeTag: { ID: string; EN: string };
  modelPath: string;
  posterImage: string;
  mapsUrl: string;
  hasTour360: boolean;
  tour360Image: string;
  paragraphsLeft: string[];
  paragraphsRight: string[];
}

const INITIAL_CAMERA_ORBIT = "5deg 85deg 3.3m";
const INITIAL_CAMERA_TARGET = "auto auto auto";
const INITIAL_FOV = "45deg";
const MIN_FOV = 20;
const MAX_FOV = 65;
const INITIAL_ZOOM_VALUE =
  ((MAX_FOV - parseFloat(INITIAL_FOV)) / (MAX_FOV - MIN_FOV)) * 100; // ≈ 44.4

const uiText = {
  ID: {
    topPill: "JELAJAH 3D INTERAKTIF",
    heroTitleLine1: "Jelajahi Kawasan Bersejarah",
    heroTitleLine2: "Pecinan Sukabumi dalam Dimensi 3D",
    heroSubtitle:
      "Eksplorasi detail arsitektur cagar budaya, museum pusaka, dan jejak akulturasi Pecinan Sukabumi melalui visualisasi 3D yang interaktif",
    viewMap: "Lihat Peta",
    autoRotate: "Auto Rotate",
    helpTitle: "Panduan Navigasi Model 3D",
    helpItems: [
      "Klik & geser (drag) model 3D untuk memutar sudut pandang secara manual 360°.",
      "Gunakan slider - / + di bawah atau scroll mouse untuk memperbesar dan memperkecil detail bangunan.",
      "Klik tombol Reset untuk mengembalikan kamera ke posisi awal, atau nonaktifkan Auto Rotate untuk mengamati satu sisi.",
    ],
    destCardTitle: "DESTINASI WISATA",
    destCardDesc: "Eksplorasi seluruh sudut destinasi dari perangkat kamu.",
    destCardBtn: "Mulai Tur Sekarang",
    tour360Title: "TUR VIRTUAL 360°",
    tour360Desc: "Jelajahi setiap sudut lokasi secara imersif dari perangkat Anda.",
    tour360Btn: "Mulai Tur Sekarang",
    bottomEyebrow: "TEKNOLOGI & DIGITAL PRESERVATION",
    bottomTitleLine1: "Jelajahi Setiap Sudut Bangunan dalam Model",
    bottomTitleLine2: "3D Interaktif",
  },
  EN: {
    topPill: "INTERACTIVE 3D EXPLORATION",
    heroTitleLine1: "Explore the Historic Area of",
    heroTitleLine2: "Sukabumi Chinatown in 3D Dimension",
    heroSubtitle:
      "Explore details of heritage architecture, heirloom museums, and cultural acculturation of Sukabumi Chinatown through interactive 3D visualization",
    viewMap: "View Map",
    autoRotate: "Auto Rotate",
    helpTitle: "3D Model Navigation Guide",
    helpItems: [
      "Click and drag the 3D model to manually orbit 360° around the building.",
      "Use the - / + slider below or mouse wheel to zoom in and out on architectural details.",
      "Click Reset to return the camera to its initial position, or toggle off Auto Rotate to inspect a single angle.",
    ],
    destCardTitle: "TOURIST DESTINATIONS",
    destCardDesc: "Explore every corner of the destinations from your device.",
    destCardBtn: "Start Tour Now",
    tour360Title: "360° VIRTUAL TOUR",
    tour360Desc: "Explore every corner of the site immersively from your device.",
    tour360Btn: "Start Tour Now",
    bottomEyebrow: "TECHNOLOGY & DIGITAL PRESERVATION",
    bottomTitleLine1: "Explore Every Corner of the Building in",
    bottomTitleLine2: "Interactive 3D Model",
  },
};

function getDefault3DDescription(name: string, lang: "ID" | "EN"): string[] {
  if (lang === "EN") {
    return [
      `This interactive 3D model allows you to explore ${name} freely as if you were standing right on site. Orbit 360° around the building from any desired angle.`,
      "Adjust camera height and viewing angles effortlessly, from a pedestrian perspective on the ground floor to a bird's-eye view overlooking the roof structure.",
      "Use the zoom controls as closely as possible to observe intricate antique wood carvings, pillar ornaments, historical inscriptions, and traditional craftsmanship.",
      "Architectural details that are difficult to observe with the naked eye can now be inspected sharply and interactively for a deeper heritage appreciation experience.",
    ];
  }
  return [
    `Model 3D interaktif ini memungkinkan Anda menjelajahi kawasan cagar budaya Odeon dan ${name} secara leluasa layaknya berada langsung di lokasi. Anda dapat memutar bebas 360° model bangunan secara orbital, mengamati fasad utama, pelataran, hingga bagian atap dari segala sudut pandang yang diinginkan.`,
    "Ubah ketinggian dan sudut pandang kamera dengan mudah, mulai dari perspektif pejalan kaki di lantai dasar hingga pandangan mata burung (bird's-eye view) ke arah lengkungan atap khas arsitektur bersejarah. Pengalaman ini memberi kebebasan penuh dalam memahami tata ruang dan keagungan arsitektur bangunan.",
    "Gunakan kontrol zoom sedekat mungkin untuk mengamati detail keindahan ukiran kayu antik, ornamen pada pilar, kaligrafi prasasti bersejarah, dan sambungan konstruksi tradisional yang menjadi mahakarya pertukangan masa lampau.",
    "Banyak ornamen puncak atap dan ukiran dinding yang biasanya sulit disaksikan dengan mata telanjang kini dapat Anda inspeksi secara jelas dan tajam. Setiap tekstur material, warna cat alami, dan lekukan arsitektur tersaji nyata untuk memberi pengalaman apresiasi warisan budaya yang mendalam dan berkesan.",
  ];
}

export default function Model3DDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { language } = useLanguage();
  const lang = (language === "EN" ? "EN" : "ID") as "ID" | "EN";
  const t = uiText[lang];

  const supabase = useMemo(() => createClient(), []);
  const [data, setData] = useState<Model3DConfig | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [notFoundState, setNotFoundState] = useState<boolean>(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const modelViewerRef = useRef<any>(null);

  const [isAutoRotate, setIsAutoRotate] = useState(true);
  const [zoomValue, setZoomValue] = useState(INITIAL_ZOOM_VALUE);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetch3D = async () => {
      const decodedId = decodeURIComponent(id);

      let { data: row, error } = await supabase
        .from("attractions")
        .select("*, scenes(id, panorama_url, is_default)")
        .eq("slug", decodedId)
        .maybeSingle();

      if (!row && !error) {
        const resById = await supabase
          .from("attractions")
          .select("*, scenes(id, panorama_url, is_default)")
          .eq("id", decodedId)
          .maybeSingle();
        row = resById.data;
        error = resById.error;
      }

      if (!isMounted) return;

      if (error || !row || !row.model_3d_url) {
        setNotFoundState(true);
        setLoading(false);
        return;
      }

      const dbScenes = Array.isArray(row.scenes)
        ? row.scenes.filter((s: any) => Boolean(s.panorama_url))
        : [];
      const defaultScene = dbScenes.find((s: any) => s.is_default) || dbScenes[0];
      const displayName = lang === "EN" ? row.name_en || row.name_id : row.name_id;

      const custom3dDesc =
        lang === "EN"
          ? row.model_3d_description_en || row.model_3d_description_id
          : row.model_3d_description_id;

      const parsedParagraphs = String(custom3dDesc || "")
        .split(/\n+/)
        .map((p: string) => p.trim())
        .filter(Boolean);

      const finalParagraphs =
        parsedParagraphs.length > 0
          ? parsedParagraphs
          : getDefault3DDescription(displayName, lang);

      const midPoint = Math.ceil(finalParagraphs.length / 2);

      setData({
        slug: row.slug || id,
        name: displayName,
        badgeTag: {
          ID: `Live Preview: ${row.name_id}`,
          EN: `Live Preview: ${row.name_en || row.name_id}`,
        },
        modelPath: row.model_3d_url,
        posterImage: row.thumbnail_url || "/bckodeon2.png",
        mapsUrl:
          row.gmaps_url ||
          `https://www.google.com/maps/search/?api=1&query=${row.lat},${row.lng}`,
        hasTour360: dbScenes.length > 0,
        tour360Image: defaultScene?.panorama_url || row.thumbnail_url || "/bckodeon.png",
        paragraphsLeft: finalParagraphs.slice(0, midPoint),
        paragraphsRight: finalParagraphs.slice(midPoint),
      });
      setLoading(false);
    };

    fetch3D();
    return () => {
      isMounted = false;
    };
  }, [id, lang, supabase]);

  useEffect(() => {
    const srcUrl =
      "https://ajax.googleapis.com/ajax/libs/model-viewer/3.4.0/model-viewer.min.js";
    let script = document.querySelector(`script[src="${srcUrl}"]`) as HTMLScriptElement;

    if (!script) {
      script = document.createElement("script");
      script.type = "module";
      script.src = srcUrl;
      document.head.appendChild(script);
    }

    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);

    const viewer = modelViewerRef.current;

    const handleCameraChange = () => {
      if (!viewer) return;
      const currentFovStr = viewer.getFieldOfView?.();
      if (!currentFovStr) return;

      const currentFov = parseFloat(currentFovStr);
      const calculatedVal = ((MAX_FOV - currentFov) / (MAX_FOV - MIN_FOV)) * 100;
      setZoomValue(Math.max(0, Math.min(100, calculatedVal)));
    };

    if (viewer) {
      viewer.addEventListener("camera-change", handleCameraChange);
    }

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      if (viewer) {
        viewer.removeEventListener("camera-change", handleCameraChange);
      }
    };
  }, [data]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FAF8F5] dark:bg-[#12100E] pt-28 pb-24 px-4 flex items-center justify-center">
        <p className="text-sm text-stone-500 dark:text-stone-400">Memuat tampilan 3D...</p>
      </main>
    );
  }

  if (notFoundState || !data) {
    notFound();
  }

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.();
    } else {
      document.exitFullscreen?.();
    }
  };

  const handleResetView = async () => {
    const viewer = modelViewerRef.current;
    if (!viewer) return;

    // Trik: set ke nilai "berbeda" dulu supaya Lit mendeteksi perubahan,
    // lalu kembalikan ke nilai awal.
    viewer.cameraOrbit = "0deg 0deg 1m";
    viewer.cameraTarget = "0m 0m 0m";
    viewer.fieldOfView = "30deg";
    await viewer.updateComplete;

    viewer.cameraOrbit = INITIAL_CAMERA_ORBIT;
    viewer.cameraTarget = INITIAL_CAMERA_TARGET;
    viewer.fieldOfView = INITIAL_FOV;
    await viewer.updateComplete;

    viewer.resetTurntableRotation?.(0); // reset rotasi dari auto-rotate
    viewer.jumpCameraToGoal?.(); // langsung lompat tanpa animasi

    setZoomValue(INITIAL_ZOOM_VALUE);
    setIsAutoRotate(true); // kembali ke kondisi awal (hapus baris ini jika tidak diinginkan)
  };

  const applyZoom = (newVal: number) => {
    const clamped = Math.max(0, Math.min(100, newVal));
    setZoomValue(clamped);
    if (modelViewerRef.current) {
      const fov = MAX_FOV - (clamped / 100) * (MAX_FOV - MIN_FOV);
      modelViewerRef.current.fieldOfView = `${fov}deg`;
    }
  };

  const handleZoomChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    applyZoom(Number(e.target.value));
  };

  return (
    <main className="min-h-screen bg-[#FAF8F5] dark:bg-[#12100E] pt-28 pb-24 px-4 sm:px-6 lg:px-8 transition-colors">
      <div className="max-w-[940px] mx-auto space-y-12">
        {/* 1. HEADER STATIS SESUAI FIGMA */}
        <section className="text-center max-w-3xl mx-auto space-y-3.5">
          <FadeIn direction="down" delay={0.1}>
            <span className="inline-block text-[10px] sm:text-xs uppercase tracking-[0.18em] text-[#79571D] dark:text-[#FFD08A] bg-[#FFF8EB] dark:bg-[#231C14] border border-[#F3D7A4] dark:border-[#FFD08A]/30 font-bold px-4 py-1.5 rounded-full">
              {t.topPill}
            </span>
          </FadeIn>

          <FadeIn direction="up" delay={0.15}>
            <h1 className="font-serif text-3xl sm:text-[42px] font-bold text-[#1F1B18] dark:text-[#EBE0DB] leading-[1.15]">
              {t.heroTitleLine1}
              <br />
              {t.heroTitleLine2}
            </h1>
          </FadeIn>

          <FadeIn direction="up" delay={0.2}>
            <p className="text-stone-600 dark:text-stone-400 text-xs sm:text-sm leading-relaxed max-w-2xl mx-auto">
              {t.heroSubtitle}
            </p>
          </FadeIn>
        </section>

        {/* 2. TOMBOL LIHAT PETA + VIEWER 3D */}
        <FadeIn direction="up" delay={0.25}>
          <div className="space-y-3">
            {/* BUTTON LIHAT PETA -> LINK GOOGLE MAPS */}
            <div className="flex items-center justify-start">
              <a
                href={data.mapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-xs font-semibold text-[#1F1B18] dark:text-stone-200 bg-white dark:bg-[#1C1917] hover:bg-stone-100 dark:hover:bg-stone-800 border border-stone-200/90 dark:border-white/15 px-3.5 py-2 rounded-lg shadow-xs transition-colors"
              >
                <span>{t.viewMap}</span>
              </a>
            </div>

            {/* BOX VIEWER 3D */}
            <div
              ref={containerRef}
              className={`relative w-full rounded-2xl overflow-hidden border border-stone-300/80 dark:border-white/15 shadow-2xl bg-gradient-to-b from-stone-800 via-stone-900 to-black transition-all ${
                isFullscreen ? "h-screen w-screen rounded-none" : "h-[440px] sm:h-[540px]"
              }`}
            >
              <model-viewer
                ref={modelViewerRef}
                src={data.modelPath}
                poster={data.posterImage}
                alt={data.name}
                loading="eager"
                camera-controls
                auto-rotate={isAutoRotate ? true : undefined}
                auto-rotate-delay="0"
                shadow-intensity="0.5"
                exposure="1"
                interaction-prompt="none"
                camera-orbit={INITIAL_CAMERA_ORBIT}
                camera-target={INITIAL_CAMERA_TARGET}
                field-of-view={INITIAL_FOV}
                min-field-of-view={`${MIN_FOV}deg`}
                max-field-of-view={`${MAX_FOV}deg`}
                style={{ width: "100%", height: "100%", backgroundColor: "transparent" }}
              />

              {/* BADGE TOP-LEFT */}
              <div className="absolute top-4 left-4 sm:top-5 sm:left-6 pointer-events-none z-20">
                <span className="bg-[#9E783B]/90 backdrop-blur-md text-white text-[11px] font-bold px-3.5 py-1.5 rounded-full border border-white/25 shadow-md">
                  {data.badgeTag[lang]}
                </span>
              </div>

              {/* 3 TOMBOL LINGKARAN TOP-RIGHT: FULLSCREEN, RESET VIEW, PANDUAN (?) */}
              <div className="absolute top-4 right-4 sm:top-5 sm:right-6 flex flex-col gap-2.5 z-20">
                <button
                  type="button"
                  onClick={toggleFullscreen}
                  title={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh"}
                  className="w-9 h-9 rounded-full bg-[#3E030B]/85 hover:bg-[#3E030B] text-white border border-white/20 backdrop-blur-md flex items-center justify-center shadow-md transition-colors"
                >
                  {isFullscreen ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleResetView}
                  title={lang === "ID" ? "Reset Posisi 3D" : "Reset 3D View"}
                  className="w-9 h-9 rounded-full bg-[#3E030B]/85 hover:bg-[#3E030B] text-white border border-white/20 backdrop-blur-md flex items-center justify-center shadow-md transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => setShowHelp((prev) => !prev)}
                  title={t.helpTitle}
                  className={`w-9 h-9 rounded-full border border-white/20 backdrop-blur-md flex items-center justify-center shadow-md transition-colors ${
                    showHelp
                      ? "bg-[#C59A3F] text-white"
                      : "bg-[#3E030B]/85 hover:bg-[#3E030B] text-white"
                  }`}
                >
                  <HelpCircle className="w-4 h-4" />
                </button>
              </div>

              {/* POPUP PANDUAN NAVIGASI 3D (?) */}
              {showHelp && (
                <div className="absolute top-16 right-16 sm:right-18 z-30 w-72 sm:w-80 bg-black/90 text-white backdrop-blur-md border border-white/20 rounded-2xl p-4 shadow-2xl space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-[#FFD08A]">
                      {t.helpTitle}
                    </span>
                    <button
                      type="button"
                      onClick={() => setShowHelp(false)}
                      className="text-stone-400 hover:text-white"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <ul className="space-y-1.5 text-[11px] text-stone-200 leading-relaxed">
                    {t.helpItems.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <span className="w-1.5 h-1.5 rounded-full bg-[#FFD08A] mt-1.5 shrink-0" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* CONTROL BAR BOTTOM-CENTER (TANPA IKON 4 ARAH) */}
              <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 w-[90%] sm:w-auto bg-white/95 dark:bg-[#1C1917]/95 backdrop-blur-md border border-stone-200/90 dark:border-white/20 text-stone-700 dark:text-stone-200 rounded-full px-4 py-2 shadow-2xl flex items-center justify-between sm:justify-center gap-4">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => applyZoom(zoomValue - 15)}
                    title="Zoom Out"
                    className="p-0.5 text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white transition-colors"
                  >
                    <ZoomOut className="w-3.5 h-3.5" />
                  </button>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    value={zoomValue}
                    onChange={handleZoomChange}
                    className="w-24 sm:w-28 h-1.5 bg-stone-200 dark:bg-stone-700 rounded-lg appearance-none cursor-pointer accent-[#8B6B35] dark:accent-[#FFD08A]"
                  />
                  <button
                    type="button"
                    onClick={() => applyZoom(zoomValue + 15)}
                    title="Zoom In"
                    className="p-0.5 text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-white transition-colors"
                  >
                    <ZoomIn className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="h-4 w-[1px] bg-stone-300 dark:bg-white/20" />

                <button
                  type="button"
                  onClick={() => setIsAutoRotate(!isAutoRotate)}
                  className="flex items-center gap-2 bg-stone-100 dark:bg-stone-800 hover:bg-stone-200 dark:hover:bg-stone-700 text-stone-800 dark:text-stone-200 text-xs font-bold px-3.5 py-1.5 rounded-full transition-colors border border-stone-200/80 dark:border-white/15 shrink-0"
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isAutoRotate ? "bg-emerald-500 animate-pulse" : "bg-stone-400"
                    }`}
                  />
                  <span>{t.autoRotate}</span>
                </button>
              </div>
            </div>
          </div>
        </FadeIn>

        {/* 3. DUA KARTU NAVIGASI SEJAJAR DI TENGAH */}
        <FadeIn direction="up" delay={0.3}>
          <div
            className={`grid grid-cols-1 ${
              data.hasTour360 ? "md:grid-cols-2 max-w-[540px]" : "max-w-[270px]"
            } gap-6 mx-auto`}
          >
            {/* CARD 1: DESTINASI WISATA */}
            <Link
              href="/atraksi"
              className="group block bg-white dark:bg-[#1C1917] rounded-2xl overflow-hidden border border-stone-200/90 dark:border-white/15 shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col justify-between"
            >
              <div>
                <div className="relative w-full h-36 overflow-hidden bg-stone-200 dark:bg-stone-800">
                  <Image
                    src="/bckodeon.png"
                    alt={t.destCardTitle}
                    fill
                    sizes="280px"
                    className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-black/20" />
                  <div className="absolute inset-0 flex items-center justify-center">
                    <div className="w-10 h-10 rounded-full bg-stone-500/85 text-white flex items-center justify-center shadow-md border border-white/30 group-hover:scale-110 transition-transform">
                      <MapPinPlus className="w-5 h-5" />
                    </div>
                  </div>
                </div>

                <div className="p-4 pb-2 space-y-1.5">
                  <h3 className="font-sans font-bold text-xs text-[#1F1B18] dark:text-stone-100 uppercase tracking-wide group-hover:text-[#3E030B] dark:group-hover:text-[#FFD08A] transition-colors">
                    {t.destCardTitle}
                  </h3>
                  <p className="text-[11px] text-stone-600 dark:text-stone-400 leading-relaxed">
                    {t.destCardDesc}
                  </p>
                </div>
              </div>

              <div className="p-4 pt-2">
                <div className="w-full inline-flex items-center justify-center gap-1.5 bg-white dark:bg-stone-800 text-[#1F1B18] dark:text-stone-100 border border-stone-300 dark:border-white/20 group-hover:bg-[#3E030B] group-hover:text-white dark:group-hover:bg-[#FFD08A] dark:group-hover:text-[#3E030B] group-hover:border-[#3E030B] text-xs font-bold py-2.5 px-4 rounded-xl transition-all">
                  <span>{t.destCardBtn}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </div>
              </div>
            </Link>

            {/* CARD 2: TUR VIRTUAL 360° */}
            {data.hasTour360 && (
              <Link
                href={`/atraksi/${data.slug}/360`}
                className="group block bg-white dark:bg-[#1C1917] rounded-2xl overflow-hidden border border-stone-200/90 dark:border-white/15 shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="relative w-full h-36 overflow-hidden bg-stone-200 dark:bg-stone-800">
                    <Image
                      src={data.tour360Image}
                      alt={t.tour360Title}
                      fill
                      sizes="280px"
                      className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-black/20" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-[#C59A3F]/90 text-white flex items-center justify-center shadow-md border border-white/30 group-hover:scale-110 transition-transform">
                        <Compass className="w-5 h-5" />
                      </div>
                    </div>
                  </div>

                  <div className="p-4 pb-2 space-y-1.5">
                    <h3 className="font-sans font-bold text-xs text-[#1F1B18] dark:text-stone-100 uppercase tracking-wide group-hover:text-[#3E030B] dark:group-hover:text-[#FFD08A] transition-colors">
                      {t.tour360Title}
                    </h3>
                    <p className="text-[11px] text-stone-600 dark:text-stone-400 leading-relaxed">
                      {t.tour360Desc}
                    </p>
                  </div>
                </div>

                <div className="p-4 pt-2">
                  <div className="w-full inline-flex items-center justify-center gap-1.5 bg-white dark:bg-stone-800 text-[#1F1B18] dark:text-stone-100 border border-stone-300 dark:border-white/20 group-hover:bg-[#3E030B] group-hover:text-white dark:group-hover:bg-[#FFD08A] dark:group-hover:text-[#3E030B] group-hover:border-[#3E030B] text-xs font-bold py-2.5 px-4 rounded-xl transition-all">
                    <span>{t.tour360Btn}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </Link>
            )}
          </div>
        </FadeIn>

        {/* 4. KARTU PENJELASAN 2 KOLOM DI BAWAH (EDITABLE PER ATRAKSI DARI SUPABASE) */}
        <FadeIn direction="up" delay={0.35}>
          <section className="bg-white dark:bg-[#1C1917] rounded-3xl p-6 sm:p-12 border border-stone-200/80 dark:border-white/15 shadow-sm space-y-8">
            <div className="text-center space-y-2.5 max-w-2xl mx-auto">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.18em] text-[#C59A3F] block">
                {t.bottomEyebrow}
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#580A14] dark:text-[#FFD08A] leading-snug">
                {t.bottomTitleLine1}
                <br />
                {t.bottomTitleLine2}
              </h2>
              <div className="w-12 h-0.5 bg-[#C59A3F]/70 mx-auto rounded-full mt-2" />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-xs sm:text-sm text-stone-600 dark:text-stone-300 leading-relaxed">
              <div className="space-y-4">
                {data.paragraphsLeft.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
              <div className="space-y-4">
                {data.paragraphsRight.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>
            </div>
          </section>
        </FadeIn>
      </div>
    </main>
  );
}