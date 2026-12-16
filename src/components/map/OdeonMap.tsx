"use client";

import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  MapPin,
  ExternalLink,
  X,
  BookOpen,
  LayoutGrid,
  Compass,
  RotateCcw,
} from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import { createClient } from "@/lib/supabase";

// Atur posisi fallback & zoom default di sini jika ingin dikunci manual
const INITIAL_MAP_CENTER: [number, number] = [-6.92185, 106.9235];
const INITIAL_MAP_ZOOM = 16.5;

// Ubah menjadi `false` jika ingin peta selalu terkunci di INITIAL_MAP_CENTER & INITIAL_MAP_ZOOM
// Ubah menjadi `true` jika ingin peta otomatis menyesuaikan zoom agar semua titik terlihat
const AUTO_FIT_ALL_MARKERS = true;

interface MapAttraction {
  id: string;
  name_id: string;
  name_en: string;
  category: "heritage" | "culinary";
  map_description_id: string | null;
  map_description_en: string | null;
  description_id: string;
  description_en: string;
  operational_hours: string;
  status_info_id: string | null;
  status_info_en: string | null;
  footer_note_id: string | null;
  footer_note_en: string | null;
  gmaps_url: string | null;
  lat: number;
  lng: number;
}

const createCustomMarker = (
  name: string,
  category: "heritage" | "culinary",
  isHovered: boolean
) => {
  const isHeritage = category === "heritage";

  const pinGradient = isHeritage
    ? "linear-gradient(135deg, #E11D48 0%, #78121F 100%)"
    : "linear-gradient(135deg, #B45309 0%, #8B4B1A 100%)";

  const labelBorderColor = isHeritage ? "#FDA4AF" : "#FCD34D";
  const circleSize = isHovered ? 38 : 34;
  const iconSize = isHovered ? 18 : 16;

  return L.divIcon({
    className: "custom-odeon-pin",
    html: `
      <div style="display: flex; flex-direction: column; align-items: center; justify-content: center; transform: translate(-50%, -85%); cursor: pointer;">
        <div style="
          background: ${pinGradient};
          width: ${circleSize}px;
          height: ${circleSize}px;
          border-radius: 9999px;
          display: flex;
          align-items: center;
          justify-content: center;
          border: 2px solid #FFFFFF;
          box-shadow: 0 4px 10px rgba(0,0,0,0.28);
          transition: all 0.2s ease-in-out;
        ">
          <svg xmlns="http://www.w3.org/2000/svg" width="${iconSize}" height="${iconSize}" viewBox="0 0 24 24" fill="none" stroke="#FFFFFF" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
            <circle cx="12" cy="10" r="3"/>
          </svg>
        </div>
        
        <div style="
          margin-top: 4px;
          background-color: rgba(255, 255, 255, 0.96);
          color: #1C1917;
          font-weight: 600;
          font-size: 11px;
          line-height: 1.2;
          padding: 3px 10px;
          border-radius: 7px;
          box-shadow: 0 2px 6px rgba(0,0,0,0.14);
          border: 1.5px solid ${labelBorderColor};
          white-space: nowrap;
          font-family: inherit;
        ">
          ${name}
        </div>
      </div>
    `,
    iconSize: [0, 0],
    iconAnchor: [0, 0],
  });
};

const mapContent = {
  ID: {
    allFilter: "Semua",
    heritageFilter: "Wisata & Budaya",
    culinaryFilter: "Kuliner Legendaris",
    spotsLabel: "Titik",
    guideButton: "Panduan Peta",
    resetView: "Reset Peta",
    guideBadge: "PANDUAN EKSPLORASI ODEON",
    guideTitle: "Jelajahi titik ikonik di kawasan pecinan",
    guideDesc:
      "Gunakan peta interaktif di bawah untuk melihat lokasi destinasi cagar budaya dan kuliner legendaris yang tersebar di koridor Jl. Pajagalan dan sekitarnya.",
    guideCard1Title: "Filter Kategori",
    guideCard1Desc: "Ganti antara semua titik, Wisata Sejarah, atau Kuliner Legendaris.",
    guideCard2Title: "Kode Warna Marker",
    guideCard2Desc: "Merah untuk cagar budaya/wisata, Cokelat/Gold untuk santapan kuliner.",
    guideCard3Title: "Klik Pin / Marker",
    guideCard3Desc: "Buka kartu detail foto, jam buka, dan petunjuk arah ke destinasi.",
    guideCard4Title: "Jarak Ramah Pejalan Kaki",
    guideCard4Desc: "Seluruh titik berdekatan (~15–20 menit) di koridor Jl. Pajagalan & sekitarnya.",
    getDirections: "Petunjuk Arah",
    footerTitle: "Kawasan Cagar Budaya & Kuliner Odeon Sukabumi",
    footerAddress: "Jl. Pajagalan, Nyomplong, Kec. Warudoyong, Kota Sukabumi, Jawa Barat 43131",
    openGmaps: "Buka di Google Maps",
  },
  EN: {
    allFilter: "All",
    heritageFilter: "Heritage & Culture",
    culinaryFilter: "Legendary Culinary",
    spotsLabel: "Spots",
    guideButton: "Map Guide",
    resetView: "Reset Map",
    guideBadge: "ODEON EXPLORATION GUIDE",
    guideTitle: "Explore iconic spots in the Chinatown area",
    guideDesc:
      "Use the interactive map below to view cultural heritage destinations and legendary culinary spots spread along the Jl. Pajagalan corridor and surroundings.",
    guideCard1Title: "Category Filter",
    guideCard1Desc: "Switch between all spots, Historical Heritage, or Legendary Culinary.",
    guideCard2Title: "Marker Color Code",
    guideCard2Desc: "Red for cultural heritage/tourism, Brown/Gold for culinary delights.",
    guideCard3Title: "Click Pin / Marker",
    guideCard3Desc: "Open detail card with info, opening hours, and directions to the destination.",
    guideCard4Title: "Walkable Distance",
    guideCard4Desc: "All spots are close together (~15–20 mins) along Jl. Pajagalan & surroundings.",
    getDirections: "Get Directions",
    footerTitle: "Odeon Sukabumi Cultural Heritage & Culinary Area",
    footerAddress: "Jl. Pajagalan, Nyomplong, Warudoyong, Sukabumi City, West Java 43131",
    openGmaps: "Open in Google Maps",
  },
};

const LEAFLET_CUSTOM_CSS = `
  .leaflet-popup-content-wrapper {
    padding: 0 !important;
    border-radius: 1.25rem !important;
    overflow: hidden !important;
    box-shadow: 0 12px 30px -5px rgba(0, 0, 0, 0.22) !important;
    background: transparent !important;
  }
  .leaflet-popup-content {
    margin: 0 !important;
    width: min(448px, 86vw) !important;
  }
  .leaflet-popup-close-button {
    top: 14px !important;
    right: 14px !important;
    font-size: 20px !important;
    color: #78716C !important;
    width: 28px !important;
    height: 28px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    border-radius: 9999px !important;
    z-index: 20 !important;
  }
  .leaflet-popup-close-button:hover {
    background-color: rgba(120, 113, 108, 0.12) !important;
    color: #1C1917 !important;
  }
  .leaflet-popup-content a,
  .leaflet-popup-content a:link,
  .leaflet-popup-content a:visited,
  .leaflet-container a,
  .leaflet-container a:link {
    text-decoration: none !important;
  }
  .leaflet-container {
    font-family: inherit !important;
  }
`;

export default function OdeonMap() {
  const [attractions, setAttractions] = useState<MapAttraction[]>([]);
  const [activeCategory, setActiveCategory] = useState<string>("Semua");
  const [showGuide, setShowGuide] = useState<boolean>(true);

  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const currentCoordinatesRef = useRef<[number, number][]>([]);

  const { language } = useLanguage();
  const isEn = language === "EN";
  const t = mapContent[isEn ? "EN" : "ID"];
  const supabase = useMemo(() => createClient(), []);

  const fitMapToSpots = useCallback((coords: [number, number][]) => {
    const map = mapInstanceRef.current;
    if (!map) return;

    map.invalidateSize();

    if (!AUTO_FIT_ALL_MARKERS || coords.length === 0) {
      map.setView(INITIAL_MAP_CENTER, INITIAL_MAP_ZOOM, { animate: true });
      return;
    }

    if (coords.length === 1) {
      map.setView(coords[0], 17, { animate: true });
      return;
    }

    const bounds = L.latLngBounds(coords);
    map.fitBounds(bounds, {
      paddingTopLeft: [70, 75],
      paddingBottomRight: [70, 50],
      maxZoom: 17,
      animate: true,
    });
  }, []);

  useEffect(() => {
    let isMounted = true;

    const loadMapSpots = async () => {
      const { data, error } = await supabase
        .from("attractions")
        .select(
          "id, name_id, name_en, category, map_description_id, map_description_en, description_id, description_en, operational_hours, status_info_id, status_info_en, footer_note_id, footer_note_en, gmaps_url, lat, lng"
        )
        .order("created_at", { ascending: true });

      if (!error && data && isMounted) {
        const validSpots = data.filter(
          (item) =>
            typeof item.lat === "number" &&
            typeof item.lng === "number" &&
            !isNaN(item.lat) &&
            !isNaN(item.lng)
        );
        setAttractions(validSpots as MapAttraction[]);
      }
    };

    loadMapSpots();
    return () => {
      isMounted = false;
    };
  }, [supabase]);

  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    const leafletEl = container as HTMLDivElement & { _leaflet_id?: number | null };
    if (leafletEl._leaflet_id) {
      leafletEl._leaflet_id = null;
    }

    const map = L.map(container, {
      center: INITIAL_MAP_CENTER,
      zoom: INITIAL_MAP_ZOOM,
      zoomSnap: 0.25,
      zoomDelta: 0.5,
      scrollWheelZoom: false,
    });

    L.tileLayer("https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}", {
      attribution: "&copy; Google Maps",
      maxZoom: 21,
    }).addTo(map);

    const markersLayer = L.layerGroup().addTo(map);

    mapInstanceRef.current = map;
    markersLayerRef.current = markersLayer;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      markersLayerRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapInstanceRef.current;
    const markersLayer = markersLayerRef.current;
    if (!map || !markersLayer) return;

    markersLayer.clearLayers();

    const filtered = attractions.filter((item) => {
      if (activeCategory === "Semua") return true;
      if (activeCategory === "Wisata & Budaya") return item.category === "heritage";
      if (activeCategory === "Kuliner Legendaris") return item.category === "culinary";
      return true;
    });

    const coordinates: [number, number][] = [];

    filtered.forEach((item) => {
      coordinates.push([item.lat, item.lng]);

      const titleText = isEn ? item.name_en : item.name_id;
      const descText = isEn
        ? item.map_description_en || item.description_en
        : item.map_description_id || item.description_id;
      const badgeText = item.category === "heritage" ? t.heritageFilter : t.culinaryFilter;

      const statusInfoText = isEn
        ? item.status_info_en || item.status_info_id
        : item.status_info_id;

      const bottomLeftNote =
        (isEn
          ? item.footer_note_en || item.footer_note_id || item.operational_hours
          : item.footer_note_id || item.operational_hours) || "";

      const googleMapsUrl =
        item.gmaps_url && item.gmaps_url.trim() !== ""
          ? item.gmaps_url
          : `https://www.google.com/maps/search/?api=1&query=${item.lat},${item.lng}`;

      const marker = L.marker([item.lat, item.lng], {
        icon: createCustomMarker(titleText, item.category, false),
      });

      const popupHtml = `
        <div class="bg-white dark:bg-[#1C1917] p-5 border border-[#E7E5E4] dark:border-white/30 rounded-[20px]">
          <div class="flex items-start gap-4 pr-6">
            <div class="w-12 h-12 rounded-2xl bg-[#78121F] text-white flex items-center justify-center shrink-0 shadow-sm border border-transparent dark:border-white/25">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
            </div>

            <div class="min-w-0 flex-1 space-y-1.5">
              <div class="flex flex-wrap items-center gap-2">
                <span class="inline-block text-[10px] font-bold uppercase tracking-wider text-[#78121F] bg-[#FFE4E6] border border-[#FDA4AF] px-2.5 py-0.5 rounded-md">
                  ${badgeText}
                </span>
                ${
                  statusInfoText
                    ? `<span class="text-xs text-[#78716C] dark:text-stone-300 font-normal">${statusInfoText}</span>`
                    : ""
                }
              </div>

              <h3 class="font-sans font-bold text-lg text-[#1C1917] dark:text-white leading-snug">
                ${titleText}
              </h3>

              <p class="text-xs sm:text-[13px] text-[#57534E] dark:text-stone-300 leading-relaxed line-clamp-2">
                ${descText}
              </p>
            </div>
          </div>

          <div class="my-3.5 border-t border-[#E7E5E4] dark:border-white/20"></div>

          <div class="flex items-center justify-between gap-3">
            <div class="flex items-center gap-1.5 text-xs text-[#78716C] dark:text-stone-300 min-w-0">
              <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-[#A8A29E] dark:text-stone-400 shrink-0"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              <span class="truncate">${bottomLeftNote}</span>
            </div>

            <a
              href="${googleMapsUrl}"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1.5 bg-[#78121F] hover:bg-[#5E0E18] text-white !text-white font-semibold px-4 py-2 rounded-xl transition-colors shadow-sm text-xs shrink-0 border border-transparent dark:border-white/25"
            >
              <span class="!text-white">${t.getDirections}</span>
              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="text-white !text-white"><path d="M15 3h6v6"/><path d="M10 14 21 3"/><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/></svg>
            </a>
          </div>
        </div>
      `;

      marker.bindPopup(popupHtml, {
        className: "custom-popup-card",
        autoPan: true,
        offset: [0, -28],
        maxWidth: 448,
      });

      marker.on("mouseover", () => {
        marker.setIcon(createCustomMarker(titleText, item.category, true));
        marker.openPopup();
      });

      marker.on("mouseout", () => {
        marker.setIcon(createCustomMarker(titleText, item.category, false));
      });

      marker.addTo(markersLayer);
    });

    currentCoordinatesRef.current = coordinates;
    fitMapToSpots(coordinates);
  }, [attractions, activeCategory, isEn, t, fitMapToSpots]);

  const handleResetView = () => {
    mapInstanceRef.current?.closePopup();
    fitMapToSpots(currentCoordinatesRef.current);
  };

  const overallKawasanGmapsUrl = "https://maps.google.com/?q=Odeon+Kampoeng+Naga+Sukabumi";
  const heritageCount = attractions.filter((i) => i.category === "heritage").length;
  const culinaryCount = attractions.filter((i) => i.category === "culinary").length;

  return (
    <div className="bg-white dark:bg-[#1C1917] rounded-3xl p-4 sm:p-6 shadow-sm border border-stone-200/90 dark:border-white/25 space-y-5 transition-colors">
      <style dangerouslySetInnerHTML={{ __html: LEAFLET_CUSTOM_CSS }} />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => setActiveCategory("Semua")}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition-all flex items-center gap-2 border ${
              activeCategory === "Semua"
                ? "bg-[#78121F] text-white border-[#78121F] dark:border-white/40 shadow-sm"
                : "bg-white dark:bg-stone-800 text-[#1C1917] dark:text-stone-200 border-[#E7E5E4] dark:border-white/20 hover:bg-stone-50 dark:hover:bg-stone-700"
            }`}
          >
            <LayoutGrid className="w-3.5 h-3.5" />
            <span>
              {t.allFilter} ({attractions.length} {t.spotsLabel})
            </span>
          </button>

          <button
            onClick={() => setActiveCategory("Wisata & Budaya")}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition-all flex items-center gap-2 border ${
              activeCategory === "Wisata & Budaya"
                ? "bg-[#78121F] text-white border-[#78121F] dark:border-white/40 shadow-sm"
                : "bg-white dark:bg-stone-800 text-[#1C1917] dark:text-stone-200 border-[#E7E5E4] dark:border-white/20 hover:bg-stone-50 dark:hover:bg-stone-700"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                activeCategory === "Wisata & Budaya" ? "bg-white" : "bg-[#78121F] dark:bg-rose-400"
              }`}
            />
            <span>
              {t.heritageFilter} ({heritageCount})
            </span>
          </button>

          <button
            onClick={() => setActiveCategory("Kuliner Legendaris")}
            className={`px-4 py-2 rounded-full text-xs font-semibold transition-all flex items-center gap-2 border ${
              activeCategory === "Kuliner Legendaris"
                ? "bg-[#9A4E12] text-white border-[#9A4E12] dark:border-white/40 shadow-sm"
                : "bg-white dark:bg-stone-800 text-[#1C1917] dark:text-stone-200 border-[#E7E5E4] dark:border-white/20 hover:bg-stone-50 dark:hover:bg-stone-700"
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                activeCategory === "Kuliner Legendaris" ? "bg-white" : "bg-[#9A4E12] dark:bg-amber-400"
              }`}
            />
            <span>
              {t.culinaryFilter} ({culinaryCount})
            </span>
          </button>
        </div>

        <button
          onClick={() => setShowGuide(!showGuide)}
          className="text-xs font-semibold px-4 py-2 rounded-full border border-[#FDE68A] dark:border-white/30 bg-[#FFFBEB] dark:bg-stone-800 text-[#78350F] dark:text-amber-200 hover:bg-amber-100/80 dark:hover:bg-stone-700 transition-colors flex items-center gap-2"
        >
          <BookOpen className="w-3.5 h-3.5 text-[#92400E] dark:text-amber-300" />
          <span>{t.guideButton}</span>
          <span className="w-1.5 h-1.5 rounded-full bg-[#D97706]" />
        </button>
      </div>

      {showGuide && (
        <div className="relative bg-[#FAF8F5] dark:bg-stone-800/80 border border-[#E7E5E4] dark:border-white/25 rounded-2xl p-5 md:p-6 transition-colors">
          <button
            onClick={() => setShowGuide(false)}
            aria-label="Tutup panduan"
            className="absolute top-3.5 right-3.5 text-[#A8A29E] hover:text-[#1C1917] dark:hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-4 flex items-start gap-3.5 pr-4">
              <div className="w-10 h-10 rounded-xl bg-[#78121F] text-white flex items-center justify-center shrink-0 shadow-sm border border-transparent dark:border-white/25">
                <BookOpen className="w-4 h-4" />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#78121F] dark:text-[#E5B869]">
                  <Compass className="w-3 h-3" />
                  <span>{t.guideBadge}</span>
                </div>
                <h4 className="font-sans font-bold text-sm text-[#1C1917] dark:text-white leading-snug">
                  {t.guideTitle}
                </h4>
                <p className="text-xs text-[#78716C] dark:text-stone-300 leading-relaxed">
                  {t.guideDesc}
                </p>
              </div>
            </div>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3 pr-0 lg:pr-5">
              <div className="bg-white dark:bg-[#1C1917] border border-[#E7E5E4] dark:border-white/20 rounded-xl p-3.5 flex items-start gap-2.5">
                <span className="mt-1.5 w-2 h-2 rounded-full bg-[#78121F] dark:bg-rose-400 shrink-0" />
                <div className="space-y-0.5">
                  <strong className="block text-xs font-bold text-[#1C1917] dark:text-white">
                    {t.guideCard1Title}
                  </strong>
                  <p className="text-[11px] text-[#78716C] dark:text-stone-300 leading-relaxed">
                    {t.guideCard1Desc}
                  </p>
                </div>
              </div>

              <div className="bg-white dark:bg-[#1C1917] border border-[#E7E5E4] dark:border-white/20 rounded-xl p-3.5 flex items-start gap-2.5">
                <span className="mt-1.5 w-2 h-2 rounded-full bg-[#B45309] dark:bg-amber-400 shrink-0" />
                <div className="space-y-0.5">
                  <strong className="block text-xs font-bold text-[#1C1917] dark:text-white">
                    {t.guideCard2Title}
                  </strong>
                  <p className="text-[11px] text-[#78716C] dark:text-stone-300 leading-relaxed">
                    {t.guideCard2Desc}
                  </p>
                </div>
              </div>

              <div className="bg-white dark:bg-[#1C1917] border border-[#E7E5E4] dark:border-white/20 rounded-xl p-3.5 flex items-start gap-2.5">
                <span className="mt-1.5 w-2 h-2 rounded-full bg-[#78121F] dark:bg-rose-400 shrink-0" />
                <div className="space-y-0.5">
                  <strong className="block text-xs font-bold text-[#1C1917] dark:text-white">
                    {t.guideCard3Title}
                  </strong>
                  <p className="text-[11px] text-[#78716C] dark:text-stone-300 leading-relaxed">
                    {t.guideCard3Desc}
                  </p>
                </div>
              </div>

              <div className="bg-white dark:bg-[#1C1917] border border-[#E7E5E4] dark:border-white/20 rounded-xl p-3.5 flex items-start gap-2.5">
                <span className="mt-1.5 w-2 h-2 rounded-full bg-[#B45309] dark:bg-amber-400 shrink-0" />
                <div className="space-y-0.5">
                  <strong className="block text-xs font-bold text-[#1C1917] dark:text-white">
                    {t.guideCard4Title}
                  </strong>
                  <p className="text-[11px] text-[#78716C] dark:text-stone-300 leading-relaxed">
                    {t.guideCard4Desc}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="relative w-full h-[480px] md:h-[520px] rounded-2xl overflow-hidden border border-stone-200 dark:border-white/25 z-10 shadow-inner">
        <div ref={mapContainerRef} className="w-full h-full" />

        {/* Tombol Reset Posisi Peta */}
        <button
          type="button"
          onClick={handleResetView}
          title={t.resetView}
          className="absolute top-3 right-3 z-[400] inline-flex items-center gap-1.5 bg-white/95 dark:bg-[#1C1917]/95 hover:bg-stone-100 dark:hover:bg-stone-800 text-[#1C1917] dark:text-stone-100 text-xs font-semibold px-3 py-2 rounded-xl border border-stone-200 dark:border-white/20 shadow-md backdrop-blur-sm transition-colors"
        >
          <RotateCcw className="w-3.5 h-3.5 text-[#78121F] dark:text-[#E5B869]" />
          <span>{t.resetView}</span>
        </button>
      </div>

      <div className="bg-[#FAF8F5] dark:bg-stone-800/80 rounded-2xl p-4 border border-[#E7E5E4] dark:border-white/25 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3 text-stone-700 dark:text-stone-200 font-medium">
          <div className="w-9 h-9 rounded-full bg-[#F5EBE9] dark:bg-stone-700 border border-[#E7D5D2] dark:border-white/20 flex items-center justify-center shrink-0">
            <MapPin className="w-4 h-4 text-[#78121F] dark:text-[#E5B869]" />
          </div>
          <div>
            <strong className="block text-[#1C1917] dark:text-white">{t.footerTitle}</strong>
            <span className="text-[#78716C] dark:text-stone-400 text-[11px]">{t.footerAddress}</span>
          </div>
        </div>

        <a
          href={overallKawasanGmapsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-2 bg-[#78121F] hover:bg-[#5E0E18] text-white px-4 py-2.5 rounded-xl font-semibold transition-colors shrink-0 shadow-sm border border-transparent dark:border-white/25"
        >
          <span>{t.openGmaps}</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>
    </div>
  );
}