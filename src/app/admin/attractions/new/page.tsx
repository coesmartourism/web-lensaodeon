'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { uploadMediaFile } from '@/lib/uploadMedia'
import { translateIdToEn } from '@/lib/translate'

function extractCoordsFromGmapsUrl(url: string): { lat: number; lng: number } | null {
  if (!url) return null
  const atMatch = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/)
  if (atMatch) return { lat: parseFloat(atMatch[1]), lng: parseFloat(atMatch[2]) }

  const dataMatch = url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/)
  if (dataMatch) return { lat: parseFloat(dataMatch[1]), lng: parseFloat(dataMatch[2]) }

  const queryMatch = url.match(/[?&](?:q|query|ll)=(-?\d+\.\d+),(-?\d+\.\d+)/)
  if (queryMatch) return { lat: parseFloat(queryMatch[1]), lng: parseFloat(queryMatch[2]) }

  return null
}

export default function NewAttractionPage() {
  const router = useRouter()
  const supabase = createClient()
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    name_id: '',
    category: 'heritage',
    operational_hours: '08.00 - 17.00 WIB',
    address: '',
    ticket_info_id: 'Bebas Masuk / Gratis',
    quote_id: '',
    top_badge_id: 'HERITAGE LANDMARK',
    image_caption_id: '',
    status_info_id: '',
    footer_note_id: '',
    gmaps_url: '',
    map_description_id: '',
    card_description_id: '',
    description_id: '',
    tour_360_description_id: '',
    model_3d_description_id: '',
  })

  const [thumbnailFile, setThumbnailFile] = useState<File | null>(null)
  const [model3dFile, setModel3dFile] = useState<File | null>(null)

  const extractedCoords = extractCoordsFromGmapsUrl(form.gmaps_url)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const cleanGmapsUrl = form.gmaps_url.trim()
    const coords = extractCoordsFromGmapsUrl(cleanGmapsUrl)

    if (!coords) {
      alert(
        'Koordinat tidak terbaca dari Link Google Maps tersebut. Pastikan menyalin URL lengkap dari address bar browser saat membuka lokasi di Google Maps (yang memuat @latitude,longitude).'
      )
      return
    }

    setSaving(true)

    try {
      let thumbnail_url = null
      let model_3d_url = null

      if (thumbnailFile) {
        thumbnail_url = await uploadMediaFile(thumbnailFile, 'thumbnails')
      }

      if (model3dFile) {
        model_3d_url = await uploadMediaFile(model3dFile, 'models')
      }

      const cleanStatusId = form.status_info_id.trim() || null
      const cleanFooterId = form.footer_note_id.trim() || null
      const cleanQuoteId = form.quote_id.trim() || null
      const cleanBadgeId = form.top_badge_id.trim() || null
      const cleanCaptionId = form.image_caption_id.trim() || null
      const cleanTour360DescId = form.tour_360_description_id.trim() || null
      const cleanModel3dDescId = form.model_3d_description_id.trim() || null

      const [
        name_en,
        map_description_en,
        card_description_en,
        description_en,
        tour_360_description_en,
        model_3d_description_en,
        ticket_info_en,
        status_info_en,
        footer_note_en,
        quote_en,
        top_badge_en,
        image_caption_en,
      ] = await Promise.all([
        translateIdToEn(form.name_id),
        translateIdToEn(form.map_description_id),
        translateIdToEn(form.card_description_id),
        translateIdToEn(form.description_id),
        cleanTour360DescId ? translateIdToEn(cleanTour360DescId) : Promise.resolve(null),
        cleanModel3dDescId ? translateIdToEn(cleanModel3dDescId) : Promise.resolve(null),
        translateIdToEn(form.ticket_info_id),
        cleanStatusId ? translateIdToEn(cleanStatusId) : Promise.resolve(null),
        cleanFooterId ? translateIdToEn(cleanFooterId) : Promise.resolve(null),
        cleanQuoteId ? translateIdToEn(cleanQuoteId) : Promise.resolve(null),
        cleanBadgeId ? translateIdToEn(cleanBadgeId) : Promise.resolve(null),
        cleanCaptionId ? translateIdToEn(cleanCaptionId) : Promise.resolve(null),
      ])

      const slug =
        form.name_id
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '') +
        '-' +
        Date.now().toString().slice(-4)

      const { error } = await supabase.from('attractions').insert({
        slug,
        name_id: form.name_id,
        name_en,
        category: form.category,
        map_description_id: form.map_description_id,
        map_description_en,
        card_description_id: form.card_description_id,
        card_description_en,
        description_id: form.description_id,
        description_en,
        tour_360_description_id: cleanTour360DescId,
        tour_360_description_en,
        model_3d_description_id: cleanModel3dDescId,
        model_3d_description_en,
        operational_hours: form.operational_hours,
        address: form.address.trim() || null,
        ticket_info_id: form.ticket_info_id.trim() || null,
        ticket_info_en,
        quote_id: cleanQuoteId,
        quote_en,
        top_badge_id: cleanBadgeId,
        top_badge_en,
        image_caption_id: cleanCaptionId,
        image_caption_en,
        status_info_id: cleanStatusId,
        status_info_en,
        footer_note_id: cleanFooterId,
        footer_note_en,
        gmaps_url: cleanGmapsUrl,
        lat: coords.lat,
        lng: coords.lng,
        thumbnail_url,
        model_3d_url,
      })

      if (error) throw error

      router.push('/admin')
    } catch (err: any) {
      alert(err.message || 'Terjadi kesalahan saat menyimpan data.')
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-slate-800">Tambah Kawasan Wisata / Kuliner</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Cukup isi dalam Bahasa Indonesia — versi Bahasa Inggris diterjemahkan otomatis saat disimpan.
            </p>
          </div>
          <Link href="/admin" className="text-sm text-slate-500 hover:text-slate-800">
            ← Kembali
          </Link>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 text-sm">
          {/* INFORMASI UTAMA */}
          <div className="space-y-4">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Nama Tempat</label>
              <input
                type="text"
                required
                value={form.name_id}
                onChange={(e) => setForm({ ...form, name_id: e.target.value })}
                placeholder="Contoh: Vihara Widhi Sakti"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Kategori</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
                >
                  <option value="heritage">Wisata & Budaya</option>
                  <option value="culinary">Kuliner Legendaris</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Jam Operasional Utama</label>
                <input
                  type="text"
                  value={form.operational_hours}
                  onChange={(e) => setForm({ ...form, operational_hours: e.target.value })}
                  placeholder="Contoh: 07.00 - 20.00 WIB"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Alamat Lengkap</label>
                <input
                  type="text"
                  required
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  placeholder="Jl. Pajagalan No.20, Nyomplong, Kota Sukabumi..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Tiket / Kisaran Harga</label>
                <input
                  type="text"
                  value={form.ticket_info_id}
                  onChange={(e) => setForm({ ...form, ticket_info_id: e.target.value })}
                  placeholder="Contoh: Bebas Masuk / Gratis"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Link Google Maps Destinasi</label>
              <input
                type="url"
                required
                value={form.gmaps_url}
                onChange={(e) => setForm({ ...form, gmaps_url: e.target.value })}
                placeholder="https://www.google.com/maps/place/Vihara+Widhi+Sakti/@-6.924823,106.924194,17z/..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
              {form.gmaps_url.trim() !== '' && (
                <p className={`text-xs mt-1.5 ${extractedCoords ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {extractedCoords
                    ? `✓ Titik peta terdeteksi otomatis (${extractedCoords.lat}, ${extractedCoords.lng})`
                    : '⚠ Tempelkan link lengkap dari address bar Google Maps (yang memuat @latitude,longitude) agar pin muncul di peta.'}
                </p>
              )}
            </div>
          </div>

          {/* 5 DESKRIPSI TAMPILAN */}
          <div className="space-y-4 bg-amber-50/50 p-5 rounded-xl border border-amber-200/80">
            <h2 className="font-bold text-slate-800 text-xs uppercase tracking-wider">
              Deskripsi Tampilan (Peta, Kartu, Detail, Tur 360°, & Model 3D)
            </h2>

            <div>
              <label className="block font-medium text-slate-700 mb-1">
                1. Deskripsi Singkat Pop-up Peta Beranda
              </label>
              <textarea
                rows={2}
                required
                value={form.map_description_id}
                onChange={(e) => setForm({ ...form, map_description_id: e.target.value })}
                placeholder="Ringkasan 1–2 kalimat singkat saat pin peta diklik di beranda..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">
                2. Deskripsi Kartu Halaman Daftar Destinasi (/atraksi)
              </label>
              <textarea
                rows={2}
                required
                value={form.card_description_id}
                onChange={(e) => setForm({ ...form, card_description_id: e.target.value })}
                placeholder="Deskripsi pengantar yang tampil di kartu halaman /atraksi..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">
                3. Cerita Sejarah & Filosofi Lengkap Halaman Detail (/atraksi/[id])
              </label>
              <textarea
                rows={5}
                required
                value={form.description_id}
                onChange={(e) => setForm({ ...form, description_id: e.target.value })}
                placeholder="Tuliskan cerita sejarah lengkap (pisahkan paragraf dengan Enter)..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">
                4. Penjelasan Eksplorasi Ruang Halaman Tur 360° (/atraksi/[id]/360){' '}
                <span className="text-xs font-normal text-slate-400">(Opsional — 2–4 paragraf, pisahkan dengan Enter)</span>
              </label>
              <textarea
                rows={4}
                value={form.tour_360_description_id}
                onChange={(e) => setForm({ ...form, tour_360_description_id: e.target.value })}
                placeholder="Jelaskan detail ruangan atau pengalaman panorama 360° (jika kosong, menggunakan teks bawaan)..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">
                5. Penjelasan Arsitektur Halaman Model 3D (/atraksi/[id]/3d){' '}
                <span className="text-xs font-normal text-slate-400">(Opsional — 2–4 paragraf, pisahkan dengan Enter)</span>
              </label>
              <textarea
                rows={4}
                value={form.model_3d_description_id}
                onChange={(e) => setForm({ ...form, model_3d_description_id: e.target.value })}
                placeholder="Jelaskan detail struktur bangunan, atap, atau ukiran pada model 3D (jika kosong, menggunakan teks bawaan)..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              />
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Kutipan / Quote Sorotan Detail <span className="text-xs font-normal text-slate-400">(Opsional)</span>
              </label>
              <input
                type="text"
                value={form.quote_id}
                onChange={(e) => setForm({ ...form, quote_id: e.target.value })}
                placeholder="Contoh: Menelusuri sejarah, merayakan keberagaman."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              />
            </div>
          </div>

          {/* KETERANGAN TAMBAHAN PETA & HERO */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Badge Atas Foto Hero <span className="text-xs font-normal text-slate-400">(Opsional)</span>
              </label>
              <input
                type="text"
                value={form.top_badge_id}
                onChange={(e) => setForm({ ...form, top_badge_id: e.target.value })}
                placeholder="Contoh: HERITAGE LANDMARK EST. 1908"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Caption Bawah Foto Hero <span className="text-xs font-normal text-slate-400">(Opsional)</span>
              </label>
              <input
                type="text"
                value={form.image_caption_id}
                onChange={(e) => setForm({ ...form, image_caption_id: e.target.value })}
                placeholder="Contoh: Tempat Ibadah tertua peninggalan etnis Tionghoa"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Info Samping Kategori Peta <span className="text-xs font-normal text-slate-400">(Opsional)</span>
              </label>
              <input
                type="text"
                value={form.status_info_id}
                onChange={(e) => setForm({ ...form, status_info_id: e.target.value })}
                placeholder="Contoh: Area Publik Terbuka"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">
                Keterangan Bawah Pop-up Peta <span className="text-xs font-normal text-slate-400">(Opsional)</span>
              </label>
              <input
                type="text"
                value={form.footer_note_id}
                onChange={(e) => setForm({ ...form, footer_note_id: e.target.value })}
                placeholder="Contoh: Buka Setiap Hari"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              />
            </div>
          </div>

          {/* MEDIA: THUMBNAIL & MODEL 3D */}
          <div className="space-y-4 pt-4 border-t border-slate-200">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Foto Utama / Thumbnail (.jpg / .png)</label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-600"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">File Model 3D (.glb) — Opsional</label>
                <input
                  type="file"
                  accept=".glb,.gltf"
                  onChange={(e) => setModel3dFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-600"
                />
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900">
              <strong>Info Tur Virtual 360°:</strong> Pengaturan foto panorama 360° per ruangan dan titik koordinat hotspot dapat dikelola langsung melalui menu <strong>Editor 360°</strong> di dashboard admin setelah data destinasi ini disimpan.
            </div>
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg transition disabled:opacity-50"
            >
              {saving ? 'Menerjemahkan & Menyimpan...' : 'Simpan Kawasan Wisata'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}