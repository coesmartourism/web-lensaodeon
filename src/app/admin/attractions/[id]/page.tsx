'use client'

import { useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { uploadMediaFile } from '@/lib/uploadMedia'
import { translateIdToEn } from '@/lib/translate'

export default function EditAttractionPage() {
  const params = useParams()
  const attractionId = params.id as string
  const router = useRouter()
  const supabase = createClient()

  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [form, setForm] = useState({
    name_id: '',
    category: 'heritage',
    description_id: '',
    operational_hours: '',
    lat: '',
    lng: '',
    thumbnail_url: '' as string | null,
    model_3d_url: '' as string | null,
  })

  const [newThumbnailFile, setNewThumbnailFile] = useState<File | null>(null)
  const [newModel3dFile, setNewModel3dFile] = useState<File | null>(null)
  const [removeModel3d, setRemoveModel3d] = useState(false)

  // Ambil data atraksi yang akan diedit
  useEffect(() => {
    const fetchAttraction = async () => {
      const { data, error } = await supabase
        .from('attractions')
        .select('*')
        .eq('id', attractionId)
        .single()

      if (error || !data) {
        alert('Data kawasan wisata tidak ditemukan.')
        router.push('/admin')
        return
      }

      setForm({
        name_id: data.name_id || '',
        category: data.category || 'heritage',
        description_id: data.description_id || '',
        operational_hours: data.operational_hours || '',
        lat: String(data.lat ?? ''),
        lng: String(data.lng ?? ''),
        thumbnail_url: data.thumbnail_url,
        model_3d_url: data.model_3d_url,
      })
      setLoading(false)
    }

    fetchAttraction()
  }, [attractionId, router, supabase])

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)

    try {
      let updatedThumbnailUrl = form.thumbnail_url
      let updatedModel3dUrl = removeModel3d ? null : form.model_3d_url

      // Upload thumbnail baru jika admin memilih file baru
      if (newThumbnailFile) {
        updatedThumbnailUrl = await uploadMediaFile(newThumbnailFile, 'thumbnails')
      }

      // Upload model 3D baru jika admin memilih file baru
      if (newModel3dFile) {
        updatedModel3dUrl = await uploadMediaFile(newModel3dFile, 'models')
      }

      // Terjemahkan ulang ke Bahasa Inggris secara otomatis
      const [name_en, description_en] = await Promise.all([
        translateIdToEn(form.name_id),
        translateIdToEn(form.description_id),
      ])

      const { error } = await supabase
        .from('attractions')
        .update({
          name_id: form.name_id,
          name_en,
          category: form.category,
          description_id: form.description_id,
          description_en,
          operational_hours: form.operational_hours,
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

        <form onSubmit={handleUpdate} className="space-y-5 text-sm">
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

          <div>
            <label className="block font-medium text-slate-700 mb-1">Deskripsi Sejarah / Informasi</label>
            <textarea
              rows={4}
              required
              value={form.description_id}
              onChange={(e) => setForm({ ...form, description_id: e.target.value })}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
            />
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