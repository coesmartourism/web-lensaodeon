"use client";

import { useState, useEffect, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { MapPin, ArrowRight } from "lucide-react";
import { useLanguage } from "../../context/LanguageContext";
import FadeIn from "../../components/FadeIn";
import { createClient } from "@/lib/supabase";

interface AttractionItem {
  id: string;
  slug: string;
  category: { ID: string; EN: string };
  title: { ID: string; EN: string };
  subtitle: { ID: string; EN: string };
  desc: { ID: string; EN: string };
  lat: number;
  lng: number;
  fallbackDistance: string;
  image: string;
}

function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): string {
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

  return distance < 1000 ? `${Math.round(distance)}m` : `${(distance / 1000).toFixed(1)}km`;
}

const FALLBACK_ATTRACTIONS: AttractionItem[] = [
  {
    id: "vihara-widhi-sakti",
    slug: "vihara-widhi-sakti",
    category: {
      ID: "Cagar Budaya & Klenteng Bersejarah (1908)",
      EN: "Heritage Site & Historic Temple (1908)",
    },
    title: { ID: "Vihara Widhi Sakti (Odeon)", EN: "Vihara Widhi Sakti (Odeon)" },
    subtitle: { ID: "Klenteng Bersejarah Sejak 1908", EN: "Historic Temple Since 1908" },
    desc: {
      ID: "Klenteng megah berumur satu abad lebih, pusat sejarah dan spiritual kawasan Odeon dengan ornamen naga kembar yang ikonik dan tradisi Cap Go Meh.",
      EN: "A century-old grand temple, the historical and spiritual heart of the Odeon area featuring iconic twin dragon ornaments and Cap Go Meh traditions.",
    },
    lat: -6.924823,
    lng: 106.924194,
    fallbackDistance: "50m",
    image: "/bckodeon2.png",
  },
  {
    id: "museum-tionghoa-sukabumi",
    slug: "museum-tionghoa-sukabumi",
    category: { ID: "Museum & Cagar Budaya", EN: "Museum & Cultural Heritage" },
    title: { ID: "Museum Tionghoa Sukabumi", EN: "Museum Tionghoa Sukabumi" },
    subtitle: {
      ID: "Pusat Dokumentasi Sejarah & Artefak Pusaka",
      EN: "Center for Historical Documentation & Heritage Artifacts",
    },
    desc: {
      ID: "Menyimpan koleksi berharga rekam jejak sejarah Sukabumi tempo doeloe, naskah kuno, foto kolonial otentik, dan artefak kebudayaan lokal Sunda-Tionghoa.",
      EN: "Houses a valuable collection recording historic Sukabumi, ancient manuscripts, authentic colonial photos, and local Sundanese-Chinese cultural artifacts.",
    },
    lat: -6.92465,
    lng: 106.9245,
    fallbackDistance: "30m",
    image: "/museum.png",
  },
  {
    id: "odeon-kopitiam",
    slug: "odeon-kopitiam",
    category: { ID: "Kedai Kopi Otentik Pecinan", EN: "Authentic Chinatown Coffee Shop" },
    title: { ID: "Odeon Kopitiam", EN: "Odeon Kopitiam" },
    subtitle: { ID: "Kuliner & Warisan Pecinan", EN: "Culinary & Chinatown Heritage" },
    desc: {
      ID: "Temukan nostalgia secangkir kopi bubuk dan kudapan hangat di kedai bermuansa tempo dulu yang autentik dengan interior kayu antik khas Pecinan.",
      EN: "Discover the nostalgia of a cup of traditional coffee and warm snacks in an authentic vintage coffee shop with classic Chinatown wooden interiors.",
    },
    lat: -6.92211,
    lng: 106.92688,
    fallbackDistance: "350m",
    image: "/kopi.png",
  },
];

const pageText = {
  ID: {
    badge: "Panduan Kawasan Bersejarah Pecinan",
    title: "Eksplorasi Kawasan Bersejarah &\nKuliner Pecinan Sukabumi",
    desc: "Menelusuri jejak akulturasi budaya, klenteng abad ke-20, museum pusaka berharga, dan kenikmatan citarasa legendaris yang terjaga melintasi generasi di kawasan Odeon.",
    moreInfo: "Info Selengkapnya",
  },
  EN: {
    badge: "Chinatown Historical Area Guide",
    title: "Explore Historic Areas &\nSukabumi Chinatown Culinary",
    desc: "Tracing the footsteps of cultural acculturation, 20th-century temples, precious heritage museums, and legendary culinary delights preserved across generations in the Odeon area.",
    moreInfo: "More Details",
  },
};

export default function AtraksiPage() {
  const { language } = useLanguage();
  const langKey = (language === "EN" ? "EN" : "ID") as "ID" | "EN";
  const t = pageText[langKey];

  const supabase = useMemo(() => createClient(), []);
  const [attractions, setAttractions] = useState<AttractionItem[]>(FALLBACK_ATTRACTIONS);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [realDistances, setRealDistances] = useState<Record<string, string>>({});

  useEffect(() => {
    let isMounted = true;

    const fetchAttractions = async () => {
      try {
        const { data, error } = await supabase
          .from("attractions")
          .select("*")
          .order("created_at", { ascending: true });

        if (!error && data && data.length > 0 && isMounted) {
          const mappedData: AttractionItem[] = data.map((row) => {
            const isCulinary = row.category === "culinary";

            return {
              id: String(row.id),
              slug: row.slug || String(row.id),
              category: {
                ID: isCulinary ? "Kuliner Legendaris Pecinan" : "Wisata & Cagar Budaya",
                EN: isCulinary ? "Legendary Chinatown Culinary" : "Heritage & Cultural Tourism",
              },
              title: {
                ID: row.name_id || "Destinasi Odeon",
                EN: row.name_en || row.name_id || "Odeon Destination",
              },
              subtitle: {
                ID:
                  row.status_info_id ||
                  (isCulinary ? "Kuliner & Warisan Pecinan" : "Destinasi Sejarah Kawasan Odeon"),
                EN:
                  row.status_info_en ||
                  (isCulinary ? "Culinary & Chinatown Heritage" : "Odeon Historical Destination"),
              },
              desc: {
                ID: row.card_description_id || row.description_id || "",
                EN:
                  row.card_description_en ||
                  row.description_en ||
                  row.card_description_id ||
                  row.description_id ||
                  "",
              },
              lat: typeof row.lat === "number" ? row.lat : -6.92185,
              lng: typeof row.lng === "number" ? row.lng : 106.9235,
              fallbackDistance: "100m",
              image: row.thumbnail_url || "/bckodeon2.png",
            };
          });

          setAttractions(mappedData);
        }
      } catch {
        // Fallback tetap digunakan
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    fetchAttractions();
    return () => {
      isMounted = false;
    };
  }, [supabase]);

  useEffect(() => {
    const applyFallbackDistances = () => {
      const fallbackMap: Record<string, string> = {};
      attractions.forEach((item) => {
        fallbackMap[item.id] = item.fallbackDistance;
      });
      setRealDistances(fallbackMap);
    };

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const userLat = position.coords.latitude;
          const userLng = position.coords.longitude;

          const distances: Record<string, string> = {};
          attractions.forEach((item) => {
            distances[item.id] = calculateDistance(userLat, userLng, item.lat, item.lng);
          });
          setRealDistances(distances);
        },
        () => applyFallbackDistances(),
        { enableHighAccuracy: true, timeout: 5000 }
      );
    } else {
      applyFallbackDistances();
    }
  }, [attractions]);

  return (
    <main className="min-h-screen bg-[#FAF7F2] dark:bg-[#12100E] pt-32 pb-24 px-4 sm:px-6 lg:px-8 transition-colors">
      <div className="max-w-7xl mx-auto space-y-12">
        <section className="text-center max-w-3xl mx-auto space-y-4">
          <FadeIn direction="down" delay={0.1}>
            <span className="inline-block text-xs uppercase tracking-widest text-[#6E2020] dark:text-[#E5B869] bg-amber-100/80 dark:bg-[#1C1917] border border-amber-200/80 dark:border-white/25 font-semibold px-4 py-1.5 rounded-full shadow-sm">
              {t.badge}
            </span>
          </FadeIn>

          <FadeIn direction="up" delay={0.2}>
            <h1 className="font-serif text-3xl sm:text-5xl font-bold text-stone-900 dark:text-stone-100 leading-tight whitespace-pre-line">
              {t.title}
            </h1>
          </FadeIn>

          <FadeIn direction="up" delay={0.3}>
            <p className="text-stone-600 dark:text-stone-400 text-sm sm:text-base leading-relaxed">
              {t.desc}
            </p>
          </FadeIn>
        </section>

        {isLoading ? (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[1, 2, 3].map((skeleton) => (
              <div
                key={skeleton}
                className="bg-white dark:bg-[#1C1917] rounded-2xl overflow-hidden border border-stone-200 dark:border-white/25 shadow-sm h-[410px] animate-pulse flex flex-col justify-between"
              >
                <div>
                  <div className="w-full h-52 bg-stone-200 dark:bg-stone-800" />
                  <div className="p-6 space-y-3">
                    <div className="h-5 w-3/4 bg-stone-200 dark:bg-stone-800 rounded" />
                    <div className="h-3 w-1/2 bg-stone-200 dark:bg-stone-800 rounded" />
                    <div className="h-3 w-full bg-stone-200 dark:bg-stone-800 rounded mt-4" />
                    <div className="h-3 w-5/6 bg-stone-200 dark:bg-stone-800 rounded" />
                  </div>
                </div>
                <div className="p-6 pt-0 flex justify-end">
                  <div className="h-9 w-32 bg-stone-200 dark:bg-stone-800 rounded-xl" />
                </div>
              </div>
            ))}
          </section>
        ) : (
          <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {attractions.map((item, idx) => (
              <FadeIn key={item.id} direction="up" delay={0.15 * ((idx % 3) + 1)}>
                <Link
                  href={`/atraksi/${item.slug}`}
                  className="group bg-white dark:bg-[#1C1917] rounded-2xl overflow-hidden border border-stone-200 dark:border-white/25 hover:border-stone-300 dark:hover:border-white/45 shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col justify-between h-full cursor-pointer"
                >
                  <div>
                    <div className="relative w-full h-52 bg-stone-100 dark:bg-stone-800 overflow-hidden">
                      <Image
                        src={item.image}
                        alt={item.title[langKey]}
                        fill
                        sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                        className="object-cover object-center group-hover:scale-105 transition-transform duration-500"
                      />
                      <div className="absolute top-3 left-3 bg-black/75 backdrop-blur-md text-amber-200 text-[10px] font-semibold px-3 py-1 rounded-full uppercase tracking-wider border border-amber-900/40 dark:border-white/20">
                        {item.category[langKey]}
                      </div>
                    </div>

                    <div className="p-6 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h2 className="font-serif font-bold text-xl text-stone-900 dark:text-stone-100 leading-snug group-hover:text-[#6E2020] dark:group-hover:text-[#E5B869] transition-colors">
                            {item.title[langKey]}
                          </h2>
                          <p className="text-xs font-medium text-[#6E2020] dark:text-[#E5B869] mt-0.5">
                            {item.subtitle[langKey]}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 text-[11px] font-bold text-amber-900 dark:text-amber-100 bg-amber-50 dark:bg-stone-800 border border-amber-200/80 dark:border-white/25 px-2 py-0.5 rounded-full shrink-0">
                          <MapPin className="w-3 h-3 text-amber-600 dark:text-[#E5B869] animate-pulse" />
                          <span>{realDistances[item.id] || "..."}</span>
                        </div>
                      </div>

                      <p className="text-xs text-stone-600 dark:text-stone-400 leading-relaxed line-clamp-3">
                        {item.desc[langKey]}
                      </p>
                    </div>
                  </div>

                  <div className="p-6 pt-0 flex justify-end">
                    <div className="inline-flex items-center gap-2 text-xs font-semibold text-stone-700 dark:text-stone-200 bg-stone-50 dark:bg-stone-800 group-hover:bg-[#6E2020] dark:group-hover:bg-[#E5B869] group-hover:text-white dark:group-hover:text-stone-950 border border-stone-200 dark:border-white/25 py-2.5 px-4 rounded-xl transition-all duration-200">
                      <span>{t.moreInfo}</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </Link>
              </FadeIn>
            ))}
          </section>
        )}
      </div>
    </main>
  );
}