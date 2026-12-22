"use client";

import { use, useState, useEffect, useRef, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Compass,
  ArrowRight,
  ChevronRight,
  ChevronLeft,
  Maximize2,
  Minimize2,
  Box,
  RotateCcw,
  HelpCircle,
  ZoomIn,
  ZoomOut,
  Eye,
  EyeOff,
  MapPinPlus,
  X,
} from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import FadeIn from "@/components/FadeIn";
import { createClient } from "@/lib/supabase";

declare global {
  interface Window {
    pannellum: any;
  }
}

interface HotspotItem {
  pitch: number;
  yaw: number;
  type: "scene" | "info";
  text: { ID: string; EN: string };
  description?: { ID: string; EN: string };
  sceneId?: string;
}

interface SceneItem {
  id: string;
  title: { ID: string; EN: string };
  image: string;
  pitch: number;
  yaw: number;
  hfov: number;
  hotSpots: HotspotItem[];
}

interface Tour360Data {
  slug: string;
  name: string;
  defaultSceneId: string;
  scenes: SceneItem[];
  mapsUrl: string;
  hasModel3d: boolean;
  model3dImage: string;
  paragraphsLeft: string[];
  paragraphsRight: string[];
}

const uiText = {
  ID: {
    topPill: "TUR VIRTUAL 360°",
    heroTitleLine1: "Jelajahi Sudut Bersejarah Pecinan",
    heroTitleLine2: "Sukabumi dalam Tampilan 360°",
    heroSubtitle:
      "Rasakan suasana otentik kawasan Odeon secara nyata dari berbagai sudut, mulai dari kemegahan klenteng bersejarah hingga deretan kuliner legendaris langsung dari perangkat Anda.",
    viewMap: "Lihat Peta",
    currentLocation: "LOKASI SEKARANG",
    hideUi: "Sembunyikan UI",
    showUi: "Tampilkan UI",
    helpTitle: "Panduan Navigasi 360°",
    helpItems: [
      "Geser layar (drag) untuk memutar pandangan 360° ke segala arah.",
      "Klik panah maju putih di lantai untuk melangkah/geser posisi di ruangan yang sama.",
      "Klik tombol portal emas atau thumbnail kiri bawah untuk berpindah ruangan/lantai.",
    ],
    destCardTitle: "DESTINASI WISATA",
    destCardDesc: "Eksplorasi seluruh sudut destinasi dari perangkat kamu.",
    destCardBtn: "Mulai Tur Sekarang",
    model3dTitle: "LIHAT MODEL 3D",
    model3dDesc: "Lihat detail arsitektur bangunan melalui model 3D interaktif.",
    model3dBtn: "Lihat Detail 3D",
    bottomEyebrow: "EKSPLORASI RUANG & TUR VIRTUAL 360°",
    bottomTitleLine1: "Jelajahi Setiap Sudut Ruang dalam Panorama",
    bottomTitleLine2: "360 Derajat",
  },
  EN: {
    topPill: "360° VIRTUAL TOUR",
    heroTitleLine1: "Explore Historic Corners of Sukabumi",
    heroTitleLine2: "Chinatown in 360° View",
    heroSubtitle:
      "Experience the authentic atmosphere of the Odeon area vividly from every angle, from historic temples to legendary culinary spots right from your device.",
    viewMap: "View Map",
    currentLocation: "CURRENT LOCATION",
    hideUi: "Hide UI",
    showUi: "Show UI",
    helpTitle: "360° Navigation Guide",
    helpItems: [
      "Drag the screen to rotate your 360° view in any direction.",
      "Click the white forward arrow on the floor to step/move within the same room.",
      "Click the gold portal button or bottom-left thumbnails to switch rooms/floors.",
    ],
    destCardTitle: "TOURIST DESTINATIONS",
    destCardDesc: "Explore every corner of the destinations from your device.",
    destCardBtn: "Start Tour Now",
    model3dTitle: "VIEW 3D MODEL",
    model3dDesc: "View detailed building architecture through interactive 3D models.",
    model3dBtn: "View 3D Details",
    bottomEyebrow: "SPACE EXPLORATION & 360° VIRTUAL TOUR",
    bottomTitleLine1: "Explore Every Corner of the Space in",
    bottomTitleLine2: "360-Degree Panorama",
  },
};

function getDefaultDescription(name: string, lang: "ID" | "EN"): string[] {
  if (lang === "EN") {
    return [
      `This interactive 360° virtual tour allows you to explore ${name} freely as if you were standing right on location. Pan 360° horizontally and 180° vertically to observe architectural details from every angle.`,
      "Tilt the camera upward to admire traditional roof ornaments and antique wooden ceilings, or look downward to inspect historic stone flooring and spatial layouts.",
      "Use the visual zoom controls to closely inspect intricate wood carvings, historical plaques, and traditional craftsmanship.",
      "Wall ornaments and heritage artifacts can now be inspected clearly without physical barriers, creating an immersive cultural appreciation experience.",
    ];
  }
  return [
    `Tur virtual interaktif 360° ini memungkinkan Anda menjelajahi kawasan cagar budaya Odeon dan ${name} secara leluasa layaknya berada langsung di lokasi. Anda dapat mengarahkan pandangan 360° horizontal serta 180° vertikal, mengamati ruang utama hingga serambi dari segala sudut pandang yang diinginkan.`,
    "Arahkan pandangan kamera ke atas untuk menatap kemegahan ornamen atap dan langit-langit berukir kayu antik khas arsitektur bersejarah, atau arahkan ke bawah untuk menyaksikan detail lantai dan tata ruang autentik. Pengalaman ini memberi kebebasan penuh dalam memahami keagungan arsitektur bangunan bersejarah ini.",
    "Gunakan fitur perbesaran visual sedekat mungkin untuk mengamati detail keindahan ukiran kayu antik, ornamen pilar, prasasti bersejarah, dan sambungan konstruksi tradisional yang menjadi mahakarya masa lampau.",
    "Banyak ornamen dinding dan koleksi benda bersejarah yang kini dapat Anda inspeksi secara jelas dan tajam tanpa batasan fisik. Setiap tekstur material, warna alami, dan lekukan arsitektur tersaji nyata untuk memberi pengalaman apresiasi warisan budaya yang mendalam dan berkesan.",
  ];
}

export default function Tour360DetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const { language } = useLanguage();
  const lang = (language === "EN" ? "EN" : "ID") as "ID" | "EN";
  const t = uiText[lang];

  const supabase = useMemo(() => createClient(), []);
  const [data, setData] = useState<Tour360Data | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFoundState, setNotFoundState] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const viewerRef = useRef<any>(null);
  const thumbScrollRef = useRef<HTMLDivElement>(null);
  const preloadedUrlsRef = useRef<Set<string>>(new Set());

  const [currentSceneId, setCurrentSceneId] = useState<string>("");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [hideUi, setHideUi] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [zoomPercent, setZoomPercent] = useState(100);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionMode, setTransitionMode] = useState<"step" | "room">("room");
  const [activeInfoSpot, setActiveInfoSpot] = useState<{
    title: string;
    description: string;
  } | null>(null);

  const [errorDetail, setErrorDetail] = useState<string | null>(null);

  const scrollThumbnails = (direction: "left" | "right") => {
    if (!thumbScrollRef.current) return;
    thumbScrollRef.current.scrollBy({
      left: direction === "left" ? -180 : 180,
      behavior: "smooth",
    });
  };

  // Helper untuk mengecek apakah target masih di grup ruangan yang sama
  const isSameRoomGroup = (sourceId: string, targetId: string) => {
    if (!data) return false;
    const source = data.scenes.find((s) => s.id === sourceId);
    const target = data.scenes.find((s) => s.id === targetId);
    if (!source || !target) return false;

    const sourceGroup = source.title[lang].split(" - ")[0].trim().toLowerCase();
    const targetGroup = target.title[lang].split(" - ")[0].trim().toLowerCase();
    return sourceGroup === targetGroup;
  };

  // Fungsi transisi berbeda: 'step' (crossfade cepat tanpa menunduk ke lantai) vs 'room' (fade halus pindah ruangan)
  const transitionToScene = (
    targetSceneId: string,
    _yaw?: number,
    _pitch?: number,
    mode: "step" | "room" = "room"
  ) => {
    if (!viewerRef.current || targetSceneId === currentSceneId) return;

    setTransitionMode(mode);
    setIsTransitioning(true);
    setActiveInfoSpot(null);

    if (mode === "step") {
      if (viewerRef.current?.loadScene) {
        viewerRef.current.loadScene(targetSceneId, undefined, undefined, undefined, 350);
        setCurrentSceneId(targetSceneId);
        setZoomPercent(100);
      }
      setTimeout(() => setIsTransitioning(false), 380);
    } else {
      setTimeout(() => {
        if (viewerRef.current?.loadScene) {
          viewerRef.current.loadScene(targetSceneId, undefined, undefined, undefined, 900);
          setCurrentSceneId(targetSceneId);
          setZoomPercent(100);
        }
        setTimeout(() => setIsTransitioning(false), 600);
      }, 150);
    }
  };

  // 1. Fetch data atraksi + scenes + hotspots dari Supabase
  useEffect(() => {
    let isMounted = true;

    const loadTourData = async () => {
      const decodedId = decodeURIComponent(id);

      let { data: row, error } = await supabase
        .from("attractions")
        .select("*, scenes(*)")
        .eq("slug", decodedId)
        .maybeSingle();

      if (!row && !error) {
        const resById = await supabase
          .from("attractions")
          .select("*, scenes(*)")
          .eq("id", decodedId)
          .maybeSingle();
        row = resById.data;
        error = resById.error;
      }

      if (!isMounted) return;

      if (error) {
        console.error("Supabase 360 Error:", error);
        setErrorDetail(`Gagal memuat data dari Supabase: ${error.message}`);
        setLoading(false);
        return;
      }

      if (!row) {
        setNotFoundState(true);
        setLoading(false);
        return;
      }

      const rawScenes = Array.isArray(row.scenes) ? row.scenes : [];
      const sortedScenes = [...rawScenes].sort((a: any, b: any) => {
        if ((a.order_index ?? 999) !== (b.order_index ?? 999)) {
          return (a.order_index ?? 999) - (b.order_index ?? 999);
        }
        if (a.is_default && !b.is_default) return -1;
        if (!a.is_default && b.is_default) return 1;
        return 0;
      });

      const scenesWithPanorama = sortedScenes.filter((sc: any) =>
        Boolean(sc.panorama_url)
      );

      if (scenesWithPanorama.length === 0) {
        setErrorDetail(
          `Destinasi "${row.name_id}" ditemukan, tetapi belum memiliki foto panorama 360° (tabel scenes kosong).`
        );
        setLoading(false);
        return;
      }

      const sceneIds = scenesWithPanorama.map((sc: any) => sc.id).filter(Boolean);
      let hotspotsByScene: Record<string, any[]> = {};

      if (sceneIds.length > 0) {
        const { data: hsRows } = await supabase
          .from("hotspots")
          .select("*")
          .in("scene_id", sceneIds);

        if (Array.isArray(hsRows)) {
          hsRows.forEach((hs: any) => {
            const key = String(hs.scene_id);
            if (!hotspotsByScene[key]) hotspotsByScene[key] = [];
            hotspotsByScene[key].push(hs);
          });
        }
      }

      const validScenes: SceneItem[] = scenesWithPanorama.map(
        (sc: any, idx: number) => {
          const rawHotspots = Array.isArray(sc.hotspots)
            ? sc.hotspots
            : hotspotsByScene[String(sc.id)] || [];

          return {
            id: String(sc.id || `scene_${idx + 1}`),
            title: {
              ID: sc.title_id || `Ruangan ${idx + 1}`,
              EN: sc.title_en || sc.title_id || `Room ${idx + 1}`,
            },
            image: sc.panorama_url,
            pitch: Number(sc.initial_pitch) || 0,
            yaw: Number(sc.initial_yaw) || 0,
            hfov: 110,
            hotSpots: rawHotspots.map((hs: any) => ({
              pitch: Number(hs.pitch) || 0,
              yaw: Number(hs.yaw) || 0,
              type: hs.type === "scene" ? "scene" : "info",
              text: {
                ID: hs.text_id || hs.title_id || "Info",
                EN: hs.text_en || hs.text_id || hs.title_en || "Info",
              },
              description:
                hs.description_id || hs.description_en
                  ? {
                      ID: hs.description_id || "",
                      EN: hs.description_en || hs.description_id || "",
                    }
                  : undefined,
              sceneId: hs.target_scene_id
                ? String(hs.target_scene_id)
                : hs.sceneId
                ? String(hs.sceneId)
                : undefined,
            })),
          };
        }
      );

      const displayName = lang === "EN" ? row.name_en || row.name_id : row.name_id;
      const customTourDesc =
        lang === "EN"
          ? row.tour_360_description_en || row.tour_360_description_id
          : row.tour_360_description_id;

      const parsedParagraphs = String(customTourDesc || "")
        .split(/\n+/)
        .map((p: string) => p.trim())
        .filter(Boolean);

      const finalParagraphs =
        parsedParagraphs.length > 0
          ? parsedParagraphs
          : getDefaultDescription(displayName, lang);

      const midPoint = Math.ceil(finalParagraphs.length / 2);

      setData({
        slug: row.slug || id,
        name: displayName,
        defaultSceneId: validScenes[0].id,
        scenes: validScenes,
        mapsUrl:
          row.gmaps_url ||
          `https://www.google.com/maps/search/?api=1&query=${row.lat},${row.lng}`,
        hasModel3d: Boolean(row.model_3d_url),
        model3dImage: row.thumbnail_url || "/bckodeon2.png",
        paragraphsLeft: finalParagraphs.slice(0, midPoint),
        paragraphsRight: finalParagraphs.slice(midPoint),
      });

      setLoading(false);
    };

    loadTourData();
    return () => {
      isMounted = false;
    };
  }, [id, lang, supabase]);

  // 2. SMART PRELOAD: Muat diam-diam scene yang terhubung lewat hotspot + scene berikutnya
  useEffect(() => {
    if (!data || !currentSceneId) return;

    const currentScene = data.scenes.find((s) => s.id === currentSceneId);
    if (!currentScene) return;

    preloadedUrlsRef.current.add(currentScene.image);

    const urlsToPreload = new Set<string>();

    currentScene.hotSpots.forEach((hs) => {
      if (hs.type === "scene" && hs.sceneId) {
        const target = data.scenes.find((s) => s.id === hs.sceneId);
        if (target?.image) urlsToPreload.add(target.image);
      }
    });

    const idx = data.scenes.findIndex((s) => s.id === currentSceneId);
    if (idx !== -1 && data.scenes.length > 1) {
      const nextScene = data.scenes[(idx + 1) % data.scenes.length];
      if (nextScene?.image) urlsToPreload.add(nextScene.image);
    }

    const timer = setTimeout(() => {
      urlsToPreload.forEach((url) => {
        if (!preloadedUrlsRef.current.has(url)) {
          const img = new window.Image();
          img.decoding = "async";
          img.src = url;
          preloadedUrlsRef.current.add(url);
        }
      });
    }, 800);

    return () => clearTimeout(timer);
  }, [data, currentSceneId]);

  // 3. Inisialisasi Pannellum Viewer
  useEffect(() => {
    if (!data) return;

    setCurrentSceneId(data.defaultSceneId);
    setActiveInfoSpot(null);
    setZoomPercent(100);

    const cssUrl = "https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.css";
    const jsUrl = "https://cdn.jsdelivr.net/npm/pannellum@2.5.6/build/pannellum.js";

    let link = document.querySelector(`link[href="${cssUrl}"]`) as HTMLLinkElement;
    if (!link) {
      link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = cssUrl;
      document.head.appendChild(link);
    }

    const initViewer = (initialSceneId: string) => {
      if (!window.pannellum || !document.getElementById("panorama-container")) return;

      const pannellumScenes: Record<string, any> = {};
      data.scenes.forEach((sc) => {
        pannellumScenes[sc.id] = {
          type: "equirectangular",
          panorama: sc.image,
          preview: sc.image,
          pitch: sc.pitch,
          yaw: sc.yaw,
          hfov: sc.hfov,
          hotSpots: sc.hotSpots.map((hs) => {
            const spot: any = {
              pitch: hs.pitch,
              yaw: hs.yaw,
              type: hs.type,
              text: hs.text[lang],
              sceneId: hs.sceneId,
            };

            // Bedakan ikon & efek transisi antara MAJU ('step') vs PINDAH RUANGAN ('room')
            if (hs.type === "scene" && hs.sceneId) {
              const isStepMove = isSameRoomGroup(sc.id, hs.sceneId);

              spot.clickHandlerFunc = (e: MouseEvent) => {
                e.stopPropagation();
                transitionToScene(
                  hs.sceneId!,
                  hs.yaw,
                  hs.pitch,
                  isStepMove ? "step" : "room"
                );
              };

              spot.createTooltipFunc = (hotSpotDiv: HTMLElement) => {
                hotSpotDiv.style.cursor = "pointer";

                if (isStepMove) {
                  // Ikon PANAH MAJU bulat putih-emas dengan ring lembut
                  hotSpotDiv.classList.add("group");
                  hotSpotDiv.innerHTML = `
                    <div class="relative flex items-center justify-center">
                      <span class="absolute w-12 h-12 rounded-full bg-white/30 animate-ping pointer-events-none"></span>
                      <div class="relative w-10 h-10 rounded-full bg-white/95 hover:bg-[#FFD08A] border-2 border-[#3E030B]/20 shadow-xl flex items-center justify-center transition-all duration-200 group-hover:scale-110">
                        <svg class="w-5 h-5 text-[#3E030B]" fill="none" stroke="currentColor" stroke-width="2.6" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M12 19V5m0 0l-6 6m6-6l6 6" />
                        </svg>
                      </div>
                    </div>
                    <span class="pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2.5 py-1 rounded-lg bg-black/85 text-white text-[10px] font-semibold whitespace-nowrap shadow-md">
                      ${hs.text[lang]}
                    </span>
                  `;
                } else {
                  // Ikon PORTAL PINDAH RUANGAN/LANTAI berdesain kapsul gelap-emas
                  hotSpotDiv.innerHTML = `
                    <div class="group flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-full bg-[#1C1917]/90 hover:bg-[#3E030B] border border-[#FFD08A]/80 text-white shadow-2xl backdrop-blur-md transition-all duration-200 hover:scale-105 whitespace-nowrap">
                      <span class="w-6 h-6 rounded-full bg-[#C59A3F] group-hover:bg-[#FFD08A] text-white group-hover:text-[#3E030B] flex items-center justify-center transition-colors shrink-0">
                        <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M15 3h4a2 2 0 012 2v14a2 2 0 01-2 2h-4M10 17l5-5-5-5M15 12H3" />
                        </svg>
                      </span>
                      <span class="text-[11px] font-bold tracking-wide">${hs.text[lang]}</span>
                    </div>
                  `;
                }
              };
            }

            if (hs.type === "info" && hs.description?.[lang]) {
              spot.createTooltipFunc = (hotSpotDiv: HTMLElement) => {
                hotSpotDiv.classList.add("custom-info-hotspot");
                hotSpotDiv.style.cursor = "pointer";

                const infoIcon = document.createElement("div");
                infoIcon.className =
                  "w-8 h-8 rounded-full bg-amber-600/90 hover:bg-amber-500 border-2 border-white shadow-lg flex items-center justify-center text-white font-serif font-bold text-sm transition-transform hover:scale-110";
                infoIcon.textContent = "i";
                hotSpotDiv.appendChild(infoIcon);

                const hoverLabel = document.createElement("span");
                hoverLabel.textContent = hs.text[lang];
                hoverLabel.className =
                  "hotspot-hover-label pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-3 py-1.5 rounded-lg bg-black/85 text-white text-xs font-semibold whitespace-nowrap shadow-lg opacity-0 transition-opacity duration-200";
                hotSpotDiv.appendChild(hoverLabel);

                const card = document.createElement("div");
                card.className =
                  "hotspot-detail-card hidden absolute left-full top-1/2 -translate-y-1/2 ml-3 w-64 sm:w-72 max-h-60 overflow-y-auto bg-black/90 text-white backdrop-blur-md border border-[#FFD08A]/50 rounded-2xl p-3.5 shadow-2xl z-40 text-left cursor-default";
                card.style.whiteSpace = "normal";
                card.style.overflowWrap = "anywhere";
                card.style.wordBreak = "break-word";

                const header = document.createElement("div");
                header.className = "flex items-start justify-between gap-2 mb-1.5";

                const titleEl = document.createElement("h4");
                titleEl.textContent = hs.text[lang];
                titleEl.className =
                  "font-serif font-bold text-sm text-[#FFD08A] leading-snug";

                const closeBtn = document.createElement("button");
                closeBtn.type = "button";
                closeBtn.innerHTML = "✕";
                closeBtn.className =
                  "text-stone-400 hover:text-white text-xs font-bold leading-none px-1 py-0.5 shrink-0";

                const descEl = document.createElement("p");
                descEl.textContent = hs.description![lang];
                descEl.className =
                  "text-xs text-stone-200 leading-relaxed whitespace-pre-line";

                header.appendChild(titleEl);
                header.appendChild(closeBtn);
                card.appendChild(header);
                card.appendChild(descEl);
                hotSpotDiv.appendChild(card);

                hotSpotDiv.addEventListener("mouseenter", () => {
                  if (card.classList.contains("hidden")) {
                    hoverLabel.classList.remove("opacity-0");
                  }
                });
                hotSpotDiv.addEventListener("mouseleave", () => {
                  hoverLabel.classList.add("opacity-0");
                });

                card.addEventListener("mousedown", (e) => e.stopPropagation());
                card.addEventListener("click", (e) => e.stopPropagation());

                closeBtn.addEventListener("click", (e) => {
                  e.stopPropagation();
                  card.classList.add("hidden");
                });

                hotSpotDiv.addEventListener("click", (e) => {
                  e.stopPropagation();
                  const isHidden = card.classList.contains("hidden");

                  document
                    .querySelectorAll(".hotspot-detail-card")
                    .forEach((el) => el.classList.add("hidden"));

                  if (isHidden) {
                    hoverLabel.classList.add("opacity-0");
                    card.classList.remove("hidden");

                    const container = document.getElementById("panorama-container");
                    if (container) {
                      const containerRect = container.getBoundingClientRect();
                      const cardRect = card.getBoundingClientRect();
                      if (cardRect.right > containerRect.right - 12) {
                        card.classList.remove("left-full", "ml-3");
                        card.classList.add("right-full", "mr-3");
                      } else {
                        card.classList.remove("right-full", "mr-3");
                        card.classList.add("left-full", "ml-3");
                      }
                    }
                  }
                });
              };
            }

            return spot;
          }),
        };
      });

      if (viewerRef.current?.destroy) {
        try {
          viewerRef.current.destroy();
        } catch {}
      }

      viewerRef.current = window.pannellum.viewer("panorama-container", {
        default: {
          firstScene: initialSceneId,
          sceneFadeDuration: 800,
          autoLoad: true,
          showControls: false,
        },
        scenes: pannellumScenes,
      });

      viewerRef.current.on("scenechange", (newSceneId: string) => {
        setCurrentSceneId(newSceneId);
        setActiveInfoSpot(null);
        setZoomPercent(100);
      });

      viewerRef.current.on("zoomchange", (newHfov: number) => {
        const pct = Math.round((110 / Number(newHfov || 110)) * 100);
        setZoomPercent(Math.max(50, Math.min(250, pct)));
      });
    };

    if (window.pannellum) {
      initViewer(data.defaultSceneId);
    } else {
      let script = document.querySelector(`script[src="${jsUrl}"]`) as HTMLScriptElement;
      if (!script) {
        script = document.createElement("script");
        script.src = jsUrl;
        script.onload = () => initViewer(data.defaultSceneId);
        document.head.appendChild(script);
      } else {
        script.addEventListener("load", () => initViewer(data.defaultSceneId));
      }
    }

    const triggerResize = () => {
      try {
        viewerRef.current?.resize?.();
      } catch {}
    };

    const handleFullscreenChange = () => {
      const isFs = !!(
        document.fullscreenElement ||
        (document as any).webkitFullscreenElement ||
        (document as any).mozFullScreenElement ||
        (document as any).msFullscreenElement
      );
      setIsFullscreen(isFs);
      triggerResize();
      setTimeout(triggerResize, 120);
      setTimeout(triggerResize, 350);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    document.addEventListener("webkitfullscreenchange", handleFullscreenChange);

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined" && containerRef.current) {
      resizeObserver = new ResizeObserver(triggerResize);
      resizeObserver.observe(containerRef.current);
    }

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", handleFullscreenChange);
      resizeObserver?.disconnect();
      if (viewerRef.current?.destroy) {
        try {
          viewerRef.current.destroy();
        } catch {}
        viewerRef.current = null;
      }
    };
  }, [data, lang]);

  if (loading) {
    return (
      <main className="min-h-screen bg-[#FAF8F5] dark:bg-[#12100E] pt-28 pb-24 px-4 flex items-center justify-center">
        <p className="text-sm text-stone-500 dark:text-stone-400">
          Memuat tur virtual 360°...
        </p>
      </main>
    );
  }

  if (errorDetail) {
    return (
      <main className="min-h-screen bg-[#FAF8F5] dark:bg-[#12100E] pt-28 pb-24 px-4 flex items-center justify-center">
        <div className="max-w-md w-full bg-white dark:bg-[#1C1917] p-6 rounded-2xl border border-stone-200 dark:border-white/15 text-center space-y-4 shadow-sm">
          <p className="text-sm text-stone-700 dark:text-stone-300">{errorDetail}</p>
          <Link
            href="/atraksi"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#3E030B] text-white text-xs font-semibold rounded-xl"
          >
            Kembali ke Daftar Atraksi
          </Link>
        </div>
      </main>
    );
  }

  if (notFoundState || !data) {
    notFound();
  }

  const activeScene =
    data.scenes.find((s) => s.id === currentSceneId) || data.scenes[0];

  // Hanya tampilkan ruangan utama (tanpa tanda " - ") di thumbnail pojok kiri bawah
  const mainScenes = data.scenes.filter(
    (sc) => !sc.title[lang].includes(" - ")
  );
  const visibleScenes = mainScenes.length > 0 ? mainScenes : data.scenes;

  // Grup ruangan aktif (contoh: "Lantai 1 - Kanan" tetap menyalakan card "Lantai 1")
  const activeGroupName = activeScene.title[lang].split(" - ")[0].trim();
  const currentMainIndex = visibleScenes.findIndex(
    (s) => s.id === activeScene.id || s.title[lang].trim() === activeGroupName
  );

  const handleSwitchScene = (targetId: string) => {
    const mode = isSameRoomGroup(activeScene.id, targetId) ? "step" : "room";
    transitionToScene(targetId, undefined, undefined, mode);
  };

  const handlePrevScene = () => {
    if (visibleScenes.length <= 1) return;
    const baseIdx = currentMainIndex === -1 ? 0 : currentMainIndex;
    const prevIdx = (baseIdx - 1 + visibleScenes.length) % visibleScenes.length;
    handleSwitchScene(visibleScenes[prevIdx].id);
  };

  const handleNextScene = () => {
    if (visibleScenes.length <= 1) return;
    const baseIdx = currentMainIndex === -1 ? 0 : currentMainIndex;
    const nextIdx = (baseIdx + 1) % visibleScenes.length;
    handleSwitchScene(visibleScenes[nextIdx].id);
  };

  const handleZoomIn = () => {
    if (!viewerRef.current) return;
    const currentHfov = viewerRef.current.getHfov?.() || 110;
    const nextHfov = Math.max(45, currentHfov - 15);
    viewerRef.current.setHfov?.(nextHfov);
    setZoomPercent(Math.round((110 / nextHfov) * 100));
  };

  const handleZoomOut = () => {
    if (!viewerRef.current) return;
    const currentHfov = viewerRef.current.getHfov?.() || 110;
    const nextHfov = Math.min(120, currentHfov + 15);
    viewerRef.current.setHfov?.(nextHfov);
    setZoomPercent(Math.round((110 / nextHfov) * 100));
  };

  const handleResetCamera = () => {
    if (!viewerRef.current) return;
    viewerRef.current.setPitch?.(activeScene.pitch || 0);
    viewerRef.current.setYaw?.(activeScene.yaw || 0);
    viewerRef.current.setHfov?.(110);
    setZoomPercent(100);
  };

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    const doc = document as any;
    const elem = containerRef.current as any;

    if (
      !document.fullscreenElement &&
      !doc.webkitFullscreenElement &&
      !doc.mozFullScreenElement &&
      !doc.msFullscreenElement
    ) {
      elem.requestFullscreen?.() ||
        elem.webkitRequestFullscreen?.() ||
        elem.mozRequestFullScreen?.();
    } else {
      document.exitFullscreen?.() ||
        doc.webkitExitFullscreen?.() ||
        doc.mozCancelFullScreen?.();
    }
  };

  return (
    <main className="min-h-screen bg-[#FAF8F5] dark:bg-[#12100E] pt-28 pb-24 px-4 sm:px-6 lg:px-8 transition-colors">
      {/* CSS global untuk menyembunyikan ikon bulat bawaan Pannellum & scrollbar thumbnail */}
      <style jsx global>{`
        .pnlm-hotspot-base.pnlm-scene,
        .pnlm-hotspot-base.pnlm-info {
          background: transparent !important;
          background-image: none !important;
          border: none !important;
          box-shadow: none !important;
          width: auto !important;
          height: auto !important;
        }
        .no-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .no-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      <div className="max-w-[940px] mx-auto space-y-12">
        {/* 1. HEADER STATIS */}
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

        {/* 2. TOMBOL LIHAT PETA + PANORAMA VIEWER 360° */}
        <FadeIn direction="up" delay={0.25}>
          <div className="space-y-3">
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

            <div
              ref={containerRef}
              className={`relative w-full rounded-2xl overflow-hidden border border-stone-300/80 dark:border-white/15 shadow-2xl bg-[#1A1918] ${
                isFullscreen ? "h-screen w-screen rounded-none" : "h-[440px] sm:h-[540px]"
              }`}
            >
              {/* MOUNT POINT PANNELLUM + EFEK TRANSISI BERBEDA */}
              <div
                id="panorama-container"
                className={`w-full h-full ease-out ${
                  isTransitioning
                    ? transitionMode === "step"
                      ? "transition-opacity duration-300 opacity-90"
                      : "transition-opacity duration-700 opacity-60"
                    : "transition-opacity duration-300 opacity-100"
                }`}
              />

              {hideUi && (
                <button
                  type="button"
                  onClick={() => setHideUi(false)}
                  className="absolute bottom-5 right-5 z-30 inline-flex items-center gap-2 bg-black/80 hover:bg-black text-white text-xs font-semibold px-4 py-2.5 rounded-full border border-white/20 backdrop-blur-md shadow-lg transition-all"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>{t.showUi}</span>
                </button>
              )}

              {!hideUi && (
                <>
                  {/* TOP-LEFT HUD: KOMPAS + LOKASI SEKARANG */}
                  <div className="absolute top-4 left-4 sm:top-5 sm:left-6 z-20 flex items-center gap-3.5 pointer-events-none">
                    <div className="relative w-10 h-10 rounded-full bg-black/55 border border-white/25 backdrop-blur-md flex items-center justify-center text-white shadow-md">
                      <span className="absolute -top-1 text-[8px] font-bold text-[#FFD08A]">
                        N
                      </span>
                      <Compass className="w-4 h-4 text-white/90" />
                    </div>
                    <div className="drop-shadow-[0_2px_6px_rgba(0,0,0,0.85)]">
                      <span className="text-[10px] font-bold uppercase tracking-widest text-stone-300 block">
                        {t.currentLocation}
                      </span>
                      <p className="text-sm sm:text-base font-extrabold uppercase tracking-wide text-white">
                        {activeGroupName}
                      </p>
                    </div>
                  </div>

                  {/* TOP-RIGHT HUD: FULLSCREEN & BANTUAN (?) */}
                  <div className="absolute top-4 right-4 sm:top-5 sm:right-6 z-20 flex flex-col gap-2.5">
                    <button
                      type="button"
                      onClick={toggleFullscreen}
                      title={isFullscreen ? "Keluar Layar Penuh" : "Layar Penuh"}
                      className="w-9 h-9 rounded-full bg-black/60 hover:bg-[#3E030B] text-white border border-white/20 backdrop-blur-md flex items-center justify-center shadow-md transition-colors"
                    >
                      {isFullscreen ? (
                        <Minimize2 className="w-4 h-4" />
                      ) : (
                        <Maximize2 className="w-4 h-4" />
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowHelp((prev) => !prev)}
                      title={t.helpTitle}
                      className={`w-9 h-9 rounded-full border border-white/20 backdrop-blur-md flex items-center justify-center shadow-md transition-colors ${
                        showHelp
                          ? "bg-[#C59A3F] text-white"
                          : "bg-black/60 hover:bg-[#3E030B] text-white"
                      }`}
                    >
                      <HelpCircle className="w-4 h-4" />
                    </button>
                  </div>

                  {/* POPUP PANDUAN NAVIGASI (?) */}
                  {showHelp && (
                    <div className="absolute top-16 right-4 sm:right-6 z-30 w-72 sm:w-80 bg-black/90 text-white backdrop-blur-md border border-white/20 rounded-2xl p-4 shadow-2xl space-y-2.5">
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

                  {/* POPUP INFO HOTSPOT */}
                  {activeInfoSpot && (
                    <div className="absolute bottom-24 right-4 sm:right-6 z-30 w-72 sm:w-80 bg-black/90 text-white backdrop-blur-md border border-[#FFD08A]/40 rounded-2xl p-4 shadow-2xl space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h4 className="font-serif font-bold text-sm text-[#FFD08A]">
                          {activeInfoSpot.title}
                        </h4>
                        <button
                          type="button"
                          onClick={() => setActiveInfoSpot(null)}
                          className="text-stone-400 hover:text-white"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                      <p className="text-xs text-stone-200 leading-relaxed">
                        {activeInfoSpot.description}
                      </p>
                    </div>
                  )}

                  {/* BOTTOM HUD: THUMBNAIL RUANGAN DENGAN PANAH SCROLL + CONTROL BAR */}
                  <div className="absolute bottom-4 left-4 right-4 sm:bottom-5 sm:left-6 sm:right-6 z-20 flex flex-col md:flex-row items-center md:items-end justify-between gap-3 pointer-events-none">
                    <div className="flex items-center gap-1.5 max-w-full md:max-w-[58%] pointer-events-auto">
                      {visibleScenes.length > 3 && (
                        <button
                          type="button"
                          onClick={() => scrollThumbnails("left")}
                          title="Geser Kiri"
                          className="w-7 h-7 rounded-full bg-black/75 hover:bg-[#C59A3F] text-white border border-white/20 backdrop-blur-md flex items-center justify-center shrink-0 shadow-lg transition-colors"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                      )}

                      <div
                        ref={thumbScrollRef}
                        className="flex items-center gap-2.5 overflow-x-auto pb-0.5 scroll-smooth no-scrollbar"
                      >
                        {visibleScenes.map((sc) => {
                          const isActive =
                            sc.id === activeScene.id ||
                            sc.title[lang].trim() === activeGroupName;
                          return (
                            <button
                              key={sc.id}
                              type="button"
                              onClick={() => handleSwitchScene(sc.id)}
                              className={`relative w-20 h-14 sm:w-24 sm:h-16 rounded-xl overflow-hidden shrink-0 transition-all border-2 shadow-lg ${
                                isActive
                                  ? "border-[#C59A3F] scale-[1.03]"
                                  : "border-white/25 opacity-80 hover:opacity-100"
                              }`}
                            >
                              <Image
                                src={sc.image}
                                alt={sc.title[lang]}
                                fill
                                sizes="96px"
                                className="object-cover object-center"
                              />
                              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15" />
                              <span className="relative z-10 flex items-center justify-center h-full px-1.5 text-center text-[9px] sm:text-[10px] font-bold uppercase tracking-wide text-white leading-tight drop-shadow">
                                {sc.title[lang]}
                              </span>
                            </button>
                          );
                        })}
                      </div>

                      {visibleScenes.length > 3 && (
                        <button
                          type="button"
                          onClick={() => scrollThumbnails("right")}
                          title="Geser Kanan"
                          className="w-7 h-7 rounded-full bg-black/75 hover:bg-[#C59A3F] text-white border border-white/20 backdrop-blur-md flex items-center justify-center shrink-0 shadow-lg transition-colors"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      )}
                    </div>

                    <div className="pointer-events-auto bg-black/80 backdrop-blur-md border border-white/15 text-white rounded-full px-3.5 py-2 shadow-2xl flex items-center gap-2.5 sm:gap-3 text-[11px] font-semibold shrink-0">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleZoomOut}
                          title="Zoom Out"
                          className="p-1 text-stone-300 hover:text-white transition-colors"
                        >
                          <ZoomOut className="w-3.5 h-3.5" />
                        </button>
                        <span className="min-w-[34px] text-center tabular-nums text-stone-100">
                          {zoomPercent}%
                        </span>
                        <button
                          type="button"
                          onClick={handleZoomIn}
                          title="Zoom In"
                          className="p-1 text-stone-300 hover:text-white transition-colors"
                        >
                          <ZoomIn className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="h-3.5 w-[1px] bg-white/20" />

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={handlePrevScene}
                          disabled={visibleScenes.length <= 1}
                          title="Ruangan Sebelumnya"
                          className="p-1 text-stone-300 hover:text-white disabled:opacity-35 transition-colors"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={handleResetCamera}
                          title="Reset Sudut Pandang"
                          className="p-1 text-stone-300 hover:text-white transition-colors"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={handleNextScene}
                          disabled={visibleScenes.length <= 1}
                          title="Ruangan Berikutnya"
                          className="p-1 text-stone-300 hover:text-white disabled:opacity-35 transition-colors"
                        >
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="h-3.5 w-[1px] bg-white/20" />

                      <button
                        type="button"
                        onClick={() => setHideUi(true)}
                        className="inline-flex items-center gap-1.5 text-stone-200 hover:text-white pr-1 transition-colors"
                      >
                        <EyeOff className="w-3.5 h-3.5" />
                        <span>{t.hideUi}</span>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </FadeIn>

        {/* 3. DUA KARTU NAVIGASI SEJAJAR DI TENGAH */}
        <FadeIn direction="up" delay={0.3}>
          <div
            className={`grid grid-cols-1 ${
              data.hasModel3d ? "md:grid-cols-2 max-w-[540px]" : "max-w-[270px]"
            } gap-6 mx-auto`}
          >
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

            {data.hasModel3d && (
              <Link
                href={`/atraksi/${data.slug}/3d`}
                className="group block bg-white dark:bg-[#1C1917] rounded-2xl overflow-hidden border border-stone-200/90 dark:border-white/15 shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col justify-between"
              >
                <div>
                  <div className="relative w-full h-36 overflow-hidden bg-stone-200 dark:bg-stone-800">
                    <Image
                      src={data.model3dImage}
                      alt={t.model3dTitle}
                      fill
                      sizes="280px"
                      className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-black/20" />
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-10 h-10 rounded-full bg-[#8E2828]/90 text-white flex items-center justify-center shadow-md border border-white/30 group-hover:scale-110 transition-transform">
                        <Box className="w-5 h-5 stroke-[2]" />
                      </div>
                    </div>
                  </div>

                  <div className="p-4 pb-2 space-y-1.5">
                    <h3 className="font-sans font-bold text-xs text-[#1F1B18] dark:text-stone-100 uppercase tracking-wide group-hover:text-[#3E030B] dark:group-hover:text-[#FFD08A] transition-colors">
                      {t.model3dTitle}
                    </h3>
                    <p className="text-[11px] text-stone-600 dark:text-stone-400 leading-relaxed">
                      {t.model3dDesc}
                    </p>
                  </div>
                </div>

                <div className="p-4 pt-2">
                  <div className="w-full inline-flex items-center justify-center gap-1.5 bg-white dark:bg-stone-800 text-[#1F1B18] dark:text-stone-100 border border-stone-300 dark:border-white/20 group-hover:bg-[#3E030B] group-hover:text-white dark:group-hover:bg-[#FFD08A] dark:group-hover:text-[#3E030B] group-hover:border-[#3E030B] text-xs font-bold py-2.5 px-4 rounded-xl transition-all">
                    <span>{t.model3dBtn}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </Link>
            )}
          </div>
        </FadeIn>

        {/* 4. KARTU PENJELASAN 2 KOLOM DI BAWAH */}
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