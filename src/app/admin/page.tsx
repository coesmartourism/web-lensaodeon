'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'

interface Attraction {
  id: string
  slug: string
  name_id: string
  name_en: string
  category: 'heritage' | 'culinary'
  operational_hours: string
  thumbnail_url: string | null
  model_3d_url: string | null
}

export default function AdminDashboardPage() {
  const [attractions, setAttractions] = useState<Attraction[]>([])
  const [loading, setLoading] = useState(true)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const checkUserAndFetchData = async () => {
      // 1. Cek apakah admin sudah login
      const { data: { session } } = await supabase.auth.getSession()
      if (!session) {
        router.push('/admin/login')
        return
      }

      // 2. Ambil daftar atraksi dari tabel Supabase
      const { data, error } = await supabase
        .from('attractions')
        .select('*')
        .order('created_at', { ascending: false })

      if (!error && data) {
        setAttractions(data)
      }
      setLoading(false)
    }

    checkUserAndFetchData()
  }, [router, supabase])

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Yakin ingin menghapus "${name}" beserta seluruh foto 360° dan hotspot di dalamnya?`)) return

    const { error } = await supabase.from('attractions').delete().eq('id', id)
    if (!error) {
      setAttractions((prev) => prev.filter((item) => item.id !== id))
    } else {
      alert('Gagal menghapus: ' + error.message)
    }
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/admin/login')
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Memuat Dashboard Admin...</div>
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8 bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Panel Admin Lensa Odeon</h1>
            <p className="text-sm text-slate-500">Kelola kawasan cagar budaya, kuliner, model 3D, dan tur virtual 360°.</p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href="/admin/attractions/new"
              className="px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-sm font-semibold rounded-lg transition"
            >
              + Tambah Kawasan / Atraksi
            </Link>
            <button
              onClick={handleLogout}
              className="px-4 py-2.5 bg-slate-200 hover:bg-slate-300 text-slate-700 text-sm font-medium rounded-lg transition"
            >
              Logout
            </button>
          </div>
        </div>

        {/* Tabel Daftar Atraksi */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
          {attractions.length === 0 ? (
            <div className="p-12 text-center text-slate-500">
              Belum ada data kawasan wisata. Klik <strong>+ Tambah Kawasan / Atraksi</strong> untuk mulai mengisi.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-600 text-xs uppercase border-b border-slate-200">
                    <th className="p-4">Nama Tempat (ID / EN)</th>
                    <th className="p-4">Kategori</th>
                    <th className="p-4">Status Model 3D</th>
                    <th className="p-4 text-right">Aksi Pengelolaan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {attractions.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="p-4">
                        <div className="font-semibold text-slate-800">{item.name_id}</div>
                        <div className="text-xs text-slate-400">{item.name_en}</div>
                      </td>
                      <td className="p-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-medium ${
                          item.category === 'heritage' 
                            ? 'bg-amber-100 text-amber-800' 
                            : 'bg-emerald-100 text-emerald-800'
                        }`}>
                          {item.category === 'heritage' ? 'Wisata & Budaya' : 'Kuliner Legendaris'}
                        </span>
                      </td>
                      <td className="p-4">
                        {item.model_3d_url ? (
                          <span className="text-emerald-600 font-medium text-xs">✓ Tersedia (.glb)</span>
                        ) : (
                          <span className="text-slate-400 text-xs">Tidak ada</span>
                        )}
                      </td>
                      <td className="p-4 text-right space-x-2">
                        <Link
                          href={`/admin/attractions/${item.id}/scenes`}
                          className="inline-block px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-lg"
                        >
                          Kelola 360° & Hotspot
                        </Link>
                        <Link
                          href={`/admin/attractions/${item.id}/edit`}
                          className="inline-block px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 text-xs font-medium rounded-lg"
                        >
                          Edit Info & 3D
                        </Link>
                        <button
                          onClick={() => handleDelete(item.id, item.name_id)}
                          className="px-3 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 text-xs font-medium rounded-lg"
                        >
                          Hapus
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}