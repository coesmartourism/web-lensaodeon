import { createClient } from './supabase'

export interface PublicHotspot {
  id: string
  type: 'info' | 'scene'
  pitch: number
  yaw: number
  text_id: string
  text_en: string
  description_id: string | null
  description_en: string | null
  target_scene_id: string | null
}

export interface PublicScene {
  id: string
  title_id: string
  title_en: string
  panorama_url: string
  initial_pitch: number
  initial_yaw: number
  is_default: boolean
  hotspots: PublicHotspot[]
}

export interface PublicAttraction {
  id: string
  slug: string
  name_id: string
  name_en: string
  category: 'heritage' | 'culinary'
  description_id: string
  description_en: string
  operational_hours: string
  lat: number
  lng: number
  thumbnail_url: string | null
  model_3d_url: string | null
  scenes: PublicScene[]
}

export async function fetchAllAttractionsWithTours(): Promise<PublicAttraction[]> {
  const supabase = createClient()

  // Ambil attractions sekaligus relasi scenes dan hotspots di dalamnya
  const { data, error } = await supabase
    .from('attractions')
    .select(`
      *,
      scenes (
        *,
        hotspots (*)
      )
    `)
    .order('created_at', { ascending: true })

  if (error) {
    console.error('Gagal memuat data atraksi dari Supabase:', error)
    return []
  }

  return (data || []) as PublicAttraction[]
}