'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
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

export default function EditAttractionPage() {
  const params = useParams()
  const attractionId = params.id as string
  const router = useRouter()
  const supabase = createClient()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [sceneCount, setSceneCount] = useState(0)

  const [form, setForm] = useState({
    slug: '',
    name_id: '',
    category: 'heritage',
    operational_hours: '',
    address: '',
    ticket_info_id: '',
    quote_id: '',
    top_badge_id: '',
    image_caption_id: '',
    status_info_id: '',
    footer_note_id: '',
    gmaps_url: '',
    lat: '',
    lng: '',
    map_description_id: '',
    card_description_id: '',
    description_id: '',
    tour_360_description_id: '',
    model_3d_description_id: '',
    thumbnail_url: '' as string | null,
    model_3d_url: '' as string | null,
  })

  const [newThumbnailFile, setNewThumbnailFile] = useState<File | null>(null)
  const [newModel3dFile, setNewModel3dFile] = useState<File | null>(null)
  const [removeModel3d, setRemoveModel3d] = useState(false)

  useEffect(() => {
    const fetchAttraction = async () => {
      const { data, error } = await supabase
        .from('attractions')
        .select('*, scenes(id)')
        .eq('id', attractionId)
        .single()

      if (error || !data) {
        alert('Data kawasan wisata tidak ditemukan.')
        router.push('/admin')
        return
      }

      setSceneCount(Array.isArray(data.scenes) ? data.scenes.length : 0)

      setForm({
        slug: data.slug || '',
        name_id: data.name_id || '',
        category: data.category || 'heritage',
        operational_hours: data.operational_hours || '',
        address: data.address || '',
        ticket_info_id: data.ticket_info_id || '',
        quote_id: data.quote_id || '',
        top_badge_id: data.top_badge_id || '',
        image_caption_id: data.image_caption_id || '',
        status_info_id: data.status_info_id || '',
        footer_note_id: data.footer_note_id || '',
        gmaps_url: data.gmaps_url || '',
        lat: String(data.lat ?? ''),
        lng: String(data.lng ?? ''),
        map_description_id: data.map_description_id || '',
        card_description_id: data.card_description_id || '',
        description_id: data.description_id || '',
        tour_360_description_id: data.tour_360_description_id || '',
        model_3d_description_id: data.model_3d_description_id || '',
        thumbnail_url: data.thumbnail_url,
        model_3d_url: data.model_3d_url,
      })
      setLoading(false)
    }

    fetchAttraction()
  }, [attractionId, router, supabase])

  const handleGmapsChange = (val: string) => {
    const coords = extractCoordsFromGmapsUrl(val)
    if (coords) {
      setForm((prev) => ({
        ...prev,
        gmaps_url: val,
        lat: String(coords.lat),
        lng: String(coords.lng),
      }))
    } else {
      setForm((prev) => ({ ...prev, gmaps_url: val }))
    }
  }

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      let updatedThumbnailUrl = form.thumbnail_url
      let updatedModel3dUrl = removeModel3d ? null : form.model_3d_url

      if (newThumbnailFile) {
        updatedThumbnailUrl = await uploadMediaFile(newThumbnailFile, 'thumbnails')
      }

      if (newModel3dFile) {
        updatedModel3dUrl = await uploadMediaFile(newModel3dFile, 'models')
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
        translateIdToEn(form.map_description_id || form.description_id),
        translateIdToEn(form.card_description_id || form.description_id),
        translateIdToEn(form.description_id),
        cleanTour360DescId ? translateIdToEn(cleanTour360DescId) : Promise.resolve(null),
        cleanModel3dDescId ? translateIdToEn(cleanModel3dDescId) : Promise.resolve(null),
        form.ticket_info_id.trim() ? translateIdToEn(form.ticket_info_id) : Promise.resolve(null),
        cleanStatusId ? translateIdToEn(cleanStatusId) : Promise.resolve(null),
        cleanFooterId ? translateIdToEn(cleanFooterId) : Promise.resolve(null),
        cleanQuoteId ? translateIdToEn(cleanQuoteId) : Promise.resolve(null),
        cleanBadgeId ? translateIdToEn(cleanBadgeId) : Promise.resolve(null),
        cleanCaptionId ? translateIdToEn(cleanCaptionId) : Promise.resolve(null),
      ])

      const ensuredSlug =
        form.slug.trim() ||
        form.name_id
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/(^-|-$)+/g, '') +
          '-' +
          Date.now().toString().slice(-4)

      const { error } = await supabase
        .from('attractions')
        .update({
          slug: ensuredSlug,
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
          gmaps_url: form.gmaps_url.trim() || null,
          lat: parseFloat(form.lat),
          lng: parseFloat(form.lng),
          thumbnail_url: updatedThumbnailUrl,
          model_3d_url: updatedModel3dUrl,
        })
        .eq('id', attractionId)

      if (error) throw error

      router.push('/admin')
    } catch (err: any) {
      alert(err.message || 'Gagal memperbarui data.')
      setSaving(false)
    }
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Memuat data atraksi...</div>
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-3xl mx-auto bg-white rounded-2xl shadow-sm border border-slate-200 p-8">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-xl font-bold text-slate-800">Edit Kawasan Wisata & Model 3D</h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Perubahan teks Bahasa Indonesia akan otomatis diperbarui juga untuk versi Bahasa Inggris.
            </p>
          </div>
          <Link href="/admin" className="text-sm text-slate-500 hover:text-slate-800">
            ← Kembali
          </Link>
        </div>

        <form onSubmit={handleUpdate} className="space-y-6 text-sm">
          {/* INFORMASI UTAMA */}
          <div className="space-y-4">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Nama Tempat</label>
              <input
                type="text"
                required
                value={form.name_id}
                onChange={(e) => setForm({ ...form, name_id: e.target.value })}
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
                  <option value="heritage">Wisata & Cagar Budaya</option>
                  <option value="culinary">Kuliner Legendaris</option>
                </select>
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Jam Operasional</label>
                <input
                  type="text"
                  value={form.operational_hours}
                  onChange={(e) => setForm({ ...form, operational_hours: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Alamat Lengkap</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Tiket / Kisaran Harga</label>
                <input
                  type="text"
                  value={form.ticket_info_id}
                  onChange={(e) => setForm({ ...form, ticket_info_id: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
                />
              </div>
            </div>

            <div>
              <label className="block font-medium text-slate-700 mb-1">Link Google Maps Destinasi</label>
              <input
                type="url"
                value={form.gmaps_url}
                onChange={(e) => handleGmapsChange(e.target.value)}
                placeholder="https://www.google.com/maps/place/..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Latitude (Peta OdeonMap)</label>
                <input
                  type="text"
                  required
                  value={form.lat}
                  onChange={(e) => setForm({ ...form, lat: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
                />
              </div>
              <div>
                <label className="block font-medium text-slate-700 mb-1">Longitude (Peta OdeonMap)</label>
                <input
                  type="text"
                  required
                  value={form.lng}
                  onChange={(e) => setForm({ ...form, lng: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
                />
              </div>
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
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              />
            </div>
          </div>

          {/* KETERANGAN TAMBAHAN PETA & HERO */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div>
              <label className="block font-medium text-slate-700 mb-1">Badge Atas Foto Hero</label>
              <input
                type="text"
                value={form.top_badge_id}
                onChange={(e) => setForm({ ...form, top_badge_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Caption Bawah Foto Hero</label>
              <input
                type="text"
                value={form.image_caption_id}
                onChange={(e) => setForm({ ...form, image_caption_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Info Samping Kategori Peta</label>
              <input
                type="text"
                value={form.status_info_id}
                onChange={(e) => setForm({ ...form, status_info_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              />
            </div>
            <div>
              <label className="block font-medium text-slate-700 mb-1">Keterangan Bawah Pop-up Peta</label>
              <input
                type="text"
                value={form.footer_note_id}
                onChange={(e) => setForm({ ...form, footer_note_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800 bg-white"
              />
            </div>
          </div>

          {/* Bagian Ganti Thumbnail & Model 3D */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3 border-t border-slate-200">
            <div className="space-y-2">
              <label className="block font-medium text-slate-700">Foto Thumbnail</label>
              {form.thumbnail_url && (
                <img
                  src={form.thumbnail_url}
                  alt="Thumbnail saat ini"
                  className="w-full h-32 object-cover rounded-lg border border-slate-200"
                />
              )}
              <input
                type="file"
                accept="image/*"
                onChange={(e) => setNewThumbnailFile(e.target.files?.[0] || null)}
                className="w-full text-xs text-slate-600"
              />
              <p className="text-[11px] text-slate-400">Kosongkan jika tidak ingin mengganti foto thumbnail.</p>
            </div>

            <div className="space-y-2">
              <label className="block font-medium text-slate-700">File Model 3D (.glb)</label>
              {form.model_3d_url && !removeModel3d ? (
                <div className="p-2.5 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-800 flex items-center justify-between">
                  <span>✓ Model 3D terpasang</span>
                  <button
                    type="button"
                    onClick={() => setRemoveModel3d(true)}
                    className="text-red-600 hover:underline font-medium"
                  >
                    Hapus 3D
                  </button>
                </div>
              ) : (
                <p className="text-xs text-slate-400 italic">Belum ada file 3D terpasang.</p>
              )}

              <input
                type="file"
                accept=".glb,.gltf"
                onChange={(e) => {
                  setNewModel3dFile(e.target.files?.[0] || null)
                  setRemoveModel3d(false)
                }}
                className="w-full text-xs text-slate-600"
              />
              <p className="text-[11px] text-slate-400">Pilih file .glb baru untuk mengganti atau menambahkan model 3D.</p>
            </div>
          </div>

          {/* STATUS TUR VIRTUAL 360° */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-semibold text-slate-800">Tur Virtual 360° & Hotspot</p>
              <p className="text-xs text-slate-500">
                {sceneCount > 0
                  ? `Terpasang ${sceneCount} ruangan (scene) 360° untuk destinasi ini.`
                  : 'Belum ada foto 360° untuk destinasi ini (kartu 360° disembunyikan di halaman detail).'}
              </p>
            </div>
            <Link
              href={`/admin/attractions/${attractionId}/scenes`}
              className="px-4 py-2 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold text-xs transition"
            >
              Buka Editor 360° →
            </Link>
          </div>

          <div className="pt-4">
            <button
              type="submit"
              disabled={saving}
              className="w-full py-3 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg transition disabled:opacity-50"
            >
              {saving ? 'Menerjemahkan & Menyimpan Perubahan...' : 'Simpan Perubahan'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}