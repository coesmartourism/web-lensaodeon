'use client'

import { useEffect, useRef, useState, useCallback } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase'
import { uploadMediaFile } from '@/lib/uploadMedia'
import { translateIdToEn } from '@/lib/translate'
import 'pannellum/build/pannellum.css'

interface Scene {
  id: string
  attraction_id: string
  title_id: string
  title_en: string
  panorama_url: string
  is_default: boolean
  order_index?: number
}

interface Hotspot {
  id: string
  scene_id: string
  type: 'info' | 'scene'
  pitch: number
  yaw: number
  text_id: string
  text_en: string
  description_id: string | null
  description_en: string | null
  target_scene_id: string | null
}

export default function ManageScenesAndHotspotsPage() {
  const params = useParams()
  const attractionId = params.id as string
  const supabase = createClient()

  const [attractionName, setAttractionName] = useState('')
  const [scenes, setScenes] = useState<Scene[]>([])
  const [activeScene, setActiveScene] = useState<Scene | null>(null)
  const [hotspots, setHotspots] = useState<Hotspot[]>([])
  const [reordering, setReordering] = useState(false)

  // Toggle Preview Bahasa di Editor (ID / EN)
  const [previewLang, setPreviewLang] = useState<'id' | 'en'>('id')

  // State Card Preview Hotspot saat ikon hotspot diklik
  const [selectedHotspotCard, setSelectedHotspotCard] = useState<Hotspot | null>(null)

  // State Form Upload Scene Baru (Cukup Bahasa Indonesia)
  const [newSceneTitleId, setNewSceneTitleId] = useState('')
  const [panoramaFile, setPanoramaFile] = useState<File | null>(null)
  const [uploadingScene, setUploadingScene] = useState(false)

  // State Modal Edit Scene (Ganti Nama &/atau Ganti Foto 360°)
  const [editingScene, setEditingScene] = useState<Scene | null>(null)
  const [editSceneTitleId, setEditSceneTitleId] = useState('')
  const [editPanoramaFile, setEditPanoramaFile] = useState<File | null>(null)
  const [savingScene, setSavingScene] = useState(false)

  // State Modal Tambah / Edit Hotspot (Cukup Bahasa Indonesia)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingHotspotId, setEditingHotspotId] = useState<string | null>(null)
  const [coords, setCoords] = useState<{ pitch: number; yaw: number }>({ pitch: 0, yaw: 0 })
  const [hsType, setHsType] = useState<'info' | 'scene'>('info')
  const [hsTextId, setHsTextId] = useState('')
  const [hsDescId, setHsDescId] = useState('')
  const [hsTargetSceneId, setHsTargetSceneId] = useState('')
  const [savingHotspot, setSavingHotspot] = useState(false)

  const viewerRef = useRef<any>(null)
  const panoramaContainerRef = useRef<HTMLDivElement | null>(null)

  // 1. Ambil info atraksi & daftar scene (urutkan berdasarkan order_index lalu created_at)
  const fetchScenes = useCallback(async () => {
    const { data: attr } = await supabase
      .from('attractions')
      .select('name_id')
      .eq('id', attractionId)
      .single()

    if (attr) setAttractionName(attr.name_id)

    const { data: sceneList } = await supabase
      .from('scenes')
      .select('*')
      .eq('attraction_id', attractionId)
      .order('order_index', { ascending: true })
      .order('created_at', { ascending: true })

    if (sceneList && sceneList.length > 0) {
      setScenes(sceneList)
      setActiveScene((prev) => {
        if (!prev) return sceneList[0]
        const updated = sceneList.find((s) => s.id === prev.id)
        return updated || sceneList[0]
      })
    } else {
      setScenes([])
      setActiveScene(null)
    }
  }, [attractionId, supabase])

  useEffect(() => {
    fetchScenes()
  }, [fetchScenes])

  // Fungsi atur urutan scene (Naik / Turun)
  const handleMoveSceneOrder = async (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1
    if (targetIndex < 0 || targetIndex >= scenes.length) return

    setReordering(true)
    try {
      const updated = [...scenes]
      const [moved] = updated.splice(index, 1)
      updated.splice(targetIndex, 0, moved)

      // Update UI langsung agar terasa responsif
      setScenes(
        updated.map((sc, idx) => ({
          ...sc,
          order_index: idx,
          is_default: idx === 0,
        }))
      )

      // Simpan urutan baru ke Supabase
      await Promise.all(
        updated.map((sc, idx) =>
          supabase
            .from('scenes')
            .update({ order_index: idx, is_default: idx === 0 })
            .eq('id', sc.id)
        )
      )
    } catch (err: any) {
      alert('Gagal mengubah urutan ruangan: ' + err.message)
      await fetchScenes()
    } finally {
      setReordering(false)
    }
  }

  // 2. Ambil daftar hotspot milik scene yang sedang aktif
  const fetchHotspots = useCallback(async (sceneId: string) => {
    const { data } = await supabase
      .from('hotspots')
      .select('*')
      .eq('scene_id', sceneId)
      .order('created_at', { ascending: true })

    setHotspots(data || [])
  }, [supabase])

  useEffect(() => {
    if (activeScene) {
      setSelectedHotspotCard(null)
      fetchHotspots(activeScene.id)
    } else {
      setHotspots([])
    }
  }, [activeScene, fetchHotspots])

  // 3. Render Pannellum Viewer & Pasang Event Klik Koordinat + Tooltip Bahasa
  useEffect(() => {
    if (!activeScene || !panoramaContainerRef.current) return

    let isMounted = true
    let cleanupListeners: (() => void) | undefined

    const initPannellum = async () => {
      // @ts-ignore
      await import('pannellum/build/pannellum.js')
      if (!isMounted || !panoramaContainerRef.current) return

      const pannellumLib = (window as any).pannellum
      if (!pannellumLib) return

      if (viewerRef.current) {
        try {
          viewerRef.current.destroy()
        } catch (e) {}
      }

      const formattedHotspots = hotspots.map((hs) => {
        const title = previewLang === 'en' ? hs.text_en : hs.text_id
        const desc = previewLang === 'en' ? hs.description_en : hs.description_id
        const hasDescription = Boolean(desc && desc.trim() !== '')

        const hoverText = hasDescription
          ? previewLang === 'en'
            ? `${title} (Click to view information)` : `${title} (Klik untuk lihat informasi)`
          : title

        return {
          pitch: hs.pitch,
          yaw: hs.yaw,
          type: hs.type,
          text: hoverText,
          clickHandlerFunc: () => {
            if (hs.type === 'scene' && hs.target_scene_id) {
              const target = scenes.find((s) => s.id === hs.target_scene_id)
              if (target) setActiveScene(target)
            } else if (hasDescription) {
              setSelectedHotspotCard(hs)
            }
          },
        }
      })

      const viewer = pannellumLib.viewer(panoramaContainerRef.current, {
        type: 'equirectangular',
        panorama: activeScene.panorama_url,
        autoLoad: true,
        hotSpots: formattedHotspots,
      })

      viewerRef.current = viewer

      const container = panoramaContainerRef.current
      let startX = 0
      let startY = 0

      const handleMouseDown = (e: MouseEvent) => {
        startX = e.clientX
        startY = e.clientY
      }

      const handleMouseUp = (e: MouseEvent) => {
        const target = e.target as HTMLElement
        if (target.closest('.pnlm-hotspot-base') || target.closest('.pnlm-controls-container')) {
          return
        }

        const diffX = Math.abs(e.clientX - startX)
        const diffY = Math.abs(e.clientY - startY)
        if (diffX < 5 && diffY < 5) {
          const detected = viewer.mouseEventToCoords(e)
          if (detected && detected.length === 2) {
            setSelectedHotspotCard(null)
            setEditingHotspotId(null)
            setCoords({
              pitch: Number(detected[0].toFixed(2)),
              yaw: Number(detected[1].toFixed(2)),
            })
            setHsType('info')
            setHsTextId('')
            setHsDescId('')
            setHsTargetSceneId('')
            setIsModalOpen(true)
          }
        }
      }

      container.addEventListener('mousedown', handleMouseDown)
      container.addEventListener('mouseup', handleMouseUp)

      cleanupListeners = () => {
        container.removeEventListener('mousedown', handleMouseDown)
        container.removeEventListener('mouseup', handleMouseUp)
      }
    }

    initPannellum()

    return () => {
      isMounted = false
      if (cleanupListeners) cleanupListeners()
    }
  }, [activeScene, hotspots, previewLang, scenes])

  // Buka Modal Edit Scene
  const handleOpenEditScene = (scene: Scene) => {
    setEditingScene(scene)
    setEditSceneTitleId(scene.title_id)
    setEditPanoramaFile(null)
  }

  const handleCloseEditScene = () => {
    setEditingScene(null)
    setEditSceneTitleId('')
    setEditPanoramaFile(null)
  }

  // Simpan Perubahan Scene (Nama &/atau Foto 360°)
  const handleUpdateScene = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingScene) return

    setSavingScene(true)
    try {
      const title_en = await translateIdToEn(editSceneTitleId)
      const payload: Partial<Scene> = {
        title_id: editSceneTitleId,
        title_en,
      }

      if (editPanoramaFile) {
        const panorama_url = await uploadMediaFile(editPanoramaFile, 'panoramas')
        payload.panorama_url = panorama_url
      }

      const { error } = await supabase
        .from('scenes')
        .update(payload)
        .eq('id', editingScene.id)

      if (error) throw error

      handleCloseEditScene()
      await fetchScenes()
    } catch (err: any) {
      alert('Gagal memperbarui scene: ' + err.message)
    } finally {
      setSavingScene(false)
    }
  }

  // Hapus Scene beserta hotspot di dalamnya
  const handleDeleteScene = async (scene: Scene) => {
    const konfirmasi = confirm(
      `Yakin ingin menghapus ruangan "${scene.title_id}" beserta semua titik hotspot di dalamnya?`
    )
    if (!konfirmasi) return

    try {
      setSelectedHotspotCard(null)

      // Hapus hotspot yang berada di scene ini
      await supabase.from('hotspots').delete().eq('scene_id', scene.id)

      // Kosongkan target_scene_id hotspot di scene lain yang mengarah ke scene ini
      await supabase
        .from('hotspots')
        .update({ target_scene_id: null })
        .eq('target_scene_id', scene.id)

      // Hapus data scene
      const { error } = await supabase.from('scenes').delete().eq('id', scene.id)
      if (error) throw error

      if (activeScene?.id === scene.id) {
        setActiveScene(null)
      }
      await fetchScenes()
    } catch (err: any) {
      alert('Gagal menghapus scene: ' + err.message)
    }
  }

  // Buka Modal Mode EDIT Hotspot
  const handleOpenEditHotspot = (hs: Hotspot) => {
    setSelectedHotspotCard(null)
    setEditingHotspotId(hs.id)
    setCoords({ pitch: hs.pitch, yaw: hs.yaw })
    setHsType(hs.type)
    setHsTextId(hs.text_id)
    setHsDescId(hs.description_id || '')
    setHsTargetSceneId(hs.target_scene_id || '')
    setIsModalOpen(true)
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    setEditingHotspotId(null)
  }

  // 4. Upload Scene 360° Baru + Auto Translate Judul Ruangan
  const handleUploadScene = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!panoramaFile) return alert('Pilih file gambar panorama 360° terlebih dahulu!')

    setUploadingScene(true)
    try {
      const [panorama_url, title_en] = await Promise.all([
        uploadMediaFile(panoramaFile, 'panoramas'),
        translateIdToEn(newSceneTitleId),
      ])

      const { data, error } = await supabase
        .from('scenes')
        .insert({
          attraction_id: attractionId,
          title_id: newSceneTitleId,
          title_en,
          panorama_url,
          is_default: scenes.length === 0,
          order_index: scenes.length,
        })
        .select()
        .single()

      if (error) throw error

      setNewSceneTitleId('')
      setPanoramaFile(null)
      await fetchScenes()
      if (data) setActiveScene(data)
    } catch (err: any) {
      alert(err.message)
    } finally {
      setUploadingScene(false)
    }
  }

  // 5. Simpan Hotspot + Auto Translate Judul & Keterangan
  const handleSaveHotspot = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeScene) return

    setSavingHotspot(true)
    try {
      const cleanDescId = hsType === 'info' && hsDescId.trim() !== '' ? hsDescId.trim() : null

      const [text_en, translatedDescEn] = await Promise.all([
        translateIdToEn(hsTextId),
        cleanDescId ? translateIdToEn(cleanDescId) : Promise.resolve(null),
      ])

      const payload = {
        type: hsType,
        pitch: coords.pitch,
        yaw: coords.yaw,
        text_id: hsTextId,
        text_en,
        description_id: cleanDescId,
        description_en: translatedDescEn,
        target_scene_id: hsType === 'scene' ? hsTargetSceneId || null : null,
      }

      if (editingHotspotId) {
        const { error } = await supabase
          .from('hotspots')
          .update(payload)
          .eq('id', editingHotspotId)
        if (error) throw error
      } else {
        const { error } = await supabase
          .from('hotspots')
          .insert({ scene_id: activeScene.id, ...payload })
        if (error) throw error
      }

      handleCloseModal()
      await fetchHotspots(activeScene.id)
    } catch (err: any) {
      alert(err.message)
    } finally {
      setSavingHotspot(false)
    }
  }

  // 6. Hapus Hotspot
  const handleDeleteHotspot = async (hotspotId: string) => {
    if (!activeScene) return
    if (!confirm('Hapus titik hotspot ini?')) return
    setSelectedHotspotCard(null)
    await supabase.from('hotspots').delete().eq('id', hotspotId)
    await fetchHotspots(activeScene.id)
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6 md:p-8">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
          <div>
            <p className="text-xs font-semibold uppercase text-amber-600">Manajemen Tur Virtual 360°</p>
            <h1 className="text-2xl font-bold text-slate-800">{attractionName || 'Memuat...'}</h1>
          </div>
          <Link href="/admin" className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 text-sm font-medium rounded-lg">
            ← Kembali ke Dashboard
          </Link>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* KOLOM KIRI: Upload & Daftar Scene */}
          <div className="space-y-6">
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <h2 className="font-bold text-slate-800 mb-3 text-base">+ Tambah Foto 360° (Scene)</h2>
              <form onSubmit={handleUploadScene} className="space-y-3 text-sm">
                <input
                  type="text"
                  required
                  placeholder="Nama Ruangan / Area (misal: Lantai 1)"
                  value={newSceneTitleId}
                  onChange={(e) => setNewSceneTitleId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
                />
                <div>
                  <label className="block text-xs text-slate-500 mb-1">
                    File Foto Panorama Equirectangular (.jpg/.png/.webp)
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    required
                    onChange={(e) => setPanoramaFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-slate-600"
                  />
                </div>
                <button
                  type="submit"
                  disabled={uploadingScene}
                  className="w-full py-2.5 bg-amber-600 hover:bg-amber-700 text-white font-semibold rounded-lg disabled:opacity-50"
                >
                  {uploadingScene ? 'Mengunggah & Menerjemahkan...' : 'Upload Foto 360°'}
                </button>
              </form>
            </div>

            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <h2 className="font-bold text-slate-800 text-base">Daftar Ruangan / Scene ({scenes.length})</h2>
                {reordering && (
                  <span className="text-[11px] font-medium text-amber-600">Menyimpan urutan...</span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 mb-3">
                Gunakan tombol <strong>↑ / ↓</strong> untuk mengatur urutan tampil. Urutan paling atas otomatis menjadi tampilan awal.
              </p>

              {scenes.length === 0 ? (
                <p className="text-xs text-slate-400">Belum ada foto 360°. Silakan upload di atas.</p>
              ) : (
                <div className="space-y-2">
                  {scenes.map((sc, idx) => (
                    <div
                      key={sc.id}
                      onClick={() => setActiveScene(sc)}
                      className={`w-full flex items-center justify-between gap-2 p-3 rounded-xl border text-sm transition cursor-pointer ${
                        activeScene?.id === sc.id
                          ? 'border-amber-600 bg-amber-50 text-amber-900 font-semibold'
                          : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0 flex-1">
                        {/* Nomor Urut & Tombol Geser Atas/Bawah */}
                        <div className="flex flex-col gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            disabled={idx === 0 || reordering}
                            onClick={() => handleMoveSceneOrder(idx, 'up')}
                            title="Geser ke Atas"
                            className="w-5 h-4 flex items-center justify-center rounded bg-slate-100 hover:bg-amber-200 text-slate-600 disabled:opacity-30 text-[10px] leading-none"
                          >
                            ▲
                          </button>
                          <button
                            type="button"
                            disabled={idx === scenes.length - 1 || reordering}
                            onClick={() => handleMoveSceneOrder(idx, 'down')}
                            title="Geser ke Bawah"
                            className="w-5 h-4 flex items-center justify-center rounded bg-slate-100 hover:bg-amber-200 text-slate-600 disabled:opacity-30 text-[10px] leading-none"
                          >
                            ▼
                          </button>
                        </div>

                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate">{sc.title_id}</span>
                            {idx === 0 && (
                              <span className="px-1.5 py-0.5 text-[9px] font-bold uppercase rounded bg-amber-200 text-amber-900 shrink-0">
                                Awal
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-400 font-normal truncate">{sc.title_en}</div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleOpenEditScene(sc)
                          }}
                          className="px-2 py-1 text-xs font-medium text-blue-600 hover:bg-blue-50 rounded-md transition"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDeleteScene(sc)
                          }}
                          className="px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50 rounded-md transition"
                        >
                          Hapus
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* KOLOM KANAN: Visual Hotspot Editor 360° */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                <div>
                  <h2 className="font-bold text-slate-800 text-base">
                    Editor Titik Koordinat: {activeScene ? (previewLang === 'en' ? activeScene.title_en : activeScene.title_id) : '-'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    <strong>Cara pakai:</strong> Klik area kosong untuk menambah titik baru, atau klik ikon hotspot untuk melihat kartu detailnya.
                  </p>
                </div>

                {/* Tombol Tes Bahasa Preview (ID / EN) */}
                <div className="flex items-center bg-slate-100 p-1 rounded-lg border border-slate-200 text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setPreviewLang('id')}
                    className={`px-2.5 py-1 rounded-md transition ${
                      previewLang === 'id' ? 'bg-white text-amber-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    ID
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewLang('en')}
                    className={`px-2.5 py-1 rounded-md transition ${
                      previewLang === 'en' ? 'bg-white text-amber-700 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    EN
                  </button>
                </div>
              </div>

              {activeScene ? (
                <div className="relative rounded-xl overflow-hidden border border-slate-300 bg-slate-900">
                  <div
                    ref={panoramaContainerRef}
                    style={{ width: '100%', height: '450px' }}
                    className="cursor-crosshair"
                  />

                  {/* CARD DETAIL HOTSPOT */}
                  {selectedHotspotCard && (
                    <div className="absolute bottom-4 left-4 right-4 sm:left-auto sm:right-4 sm:w-80 md:w-96 bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200/80 p-5 z-20">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <span className="inline-block px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800 mb-1.5">
                            {previewLang === 'en' ? 'Information' : 'Informasi'}
                          </span>
                          <h4 className="font-bold text-slate-900 text-base leading-snug break-words">
                            {previewLang === 'en' ? selectedHotspotCard.text_en : selectedHotspotCard.text_id}
                          </h4>
                        </div>
                        <button
                          onClick={() => setSelectedHotspotCard(null)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 text-xs font-bold shrink-0"
                          title={previewLang === 'en' ? 'Close' : 'Tutup'}
                        >
                          ✕
                        </button>
                      </div>

                      <div className="mt-3 max-h-40 overflow-y-auto pr-1 text-xs text-slate-700 leading-relaxed whitespace-pre-line break-words [overflow-wrap:anywhere] border-t border-slate-100 pt-3">
                        {previewLang === 'en'
                          ? selectedHotspotCard.description_en || selectedHotspotCard.description_id
                          : selectedHotspotCard.description_id}
                      </div>

                      <div className="mt-3 pt-2.5 border-t border-slate-100 flex justify-end">
                        <button
                          onClick={() => handleOpenEditHotspot(selectedHotspotCard)}
                          className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-medium transition"
                        >
                          Edit Hotspot Ini
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div
                  style={{ width: '100%', height: '450px' }}
                  className="rounded-xl border-2 border-dashed border-slate-300 flex items-center justify-center text-slate-400 text-sm"
                >
                  Upload minimal 1 foto 360° di panel kiri untuk mulai mengatur titik hotspot.
                </div>
              )}
            </div>

            {/* Daftar Hotspot Aktif di Scene Ini */}
            {activeScene && (
              <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
                <h3 className="font-bold text-slate-800 mb-3 text-sm">
                  Daftar Hotspot pada "{activeScene.title_id}" ({hotspots.length})
                </h3>
                {hotspots.length === 0 ? (
                  <p className="text-xs text-slate-400">Belum ada titik hotspot. Klik area mana saja pada gambar 360° di atas untuk menambahkannya.</p>
                ) : (
                  <div className="divide-y divide-slate-200 text-sm">
                    {hotspots.map((hs) => (
                      <div key={hs.id} className="py-3 flex items-start justify-between gap-4">
                        <div className="space-y-1 min-w-0 flex-1">
                          <div>
                            <span className={`inline-block px-2 py-0.5 rounded text-xs font-medium mr-2 ${
                              hs.type === 'scene' ? 'bg-blue-100 text-blue-800' : 'bg-amber-100 text-amber-800'
                            }`}>
                              {hs.type === 'scene' ? 'Pindah Tempat' : 'Info'}
                            </span>
                            <span className="font-semibold text-slate-800">{hs.text_id}</span>
                            <span className="text-xs text-slate-400 ml-2">
                              (Pitch: {hs.pitch}, Yaw: {hs.yaw})
                            </span>
                          </div>
                          {hs.description_id ? (
                            <p className="text-xs text-slate-600 pl-2 border-l-2 border-amber-400 line-clamp-2 break-words [overflow-wrap:anywhere]">
                              {hs.description_id}
                            </p>
                          ) : (
                            hs.type === 'info' && (
                              <p className="text-xs text-slate-400 italic pl-2">
                                Belum ada keterangan sejarah
                              </p>
                            )
                          )}
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            onClick={() => handleOpenEditHotspot(hs)}
                            className="text-xs font-medium text-blue-600 hover:underline"
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => handleDeleteHotspot(hs.id)}
                            className="text-xs font-medium text-red-600 hover:underline"
                          >
                            Hapus
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* MODAL FORM EDIT SCENE (Ganti Nama &/atau Ganti Foto 360°) */}
      {editingScene && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl my-8">
            <h3 className="text-lg font-bold text-slate-800 mb-1">Edit Ruangan / Scene</h3>
            <p className="text-xs text-slate-500 mb-4">
              Hotspot yang sudah dipasang pada ruangan ini akan tetap tersimpan.
            </p>

            <form onSubmit={handleUpdateScene} className="space-y-3 text-sm">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Nama Ruangan / Area</label>
                <input
                  type="text"
                  required
                  value={editSceneTitleId}
                  onChange={(e) => setEditSceneTitleId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
                />
              </div>

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  Ganti Foto 360° (.jpg/.png/.webp) <span className="text-xs font-normal text-slate-400">(Opsional)</span>
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => setEditPanoramaFile(e.target.files?.[0] || null)}
                  className="w-full text-xs text-slate-600"
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  Kosongkan jika hanya ingin mengubah nama ruangan.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleCloseEditScene}
                  className="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingScene}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold disabled:opacity-50"
                >
                  {savingScene ? 'Menyimpan...' : 'Simpan Perubahan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL FORM TAMBAH / EDIT HOTSPOT */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl my-8">
            <h3 className="text-lg font-bold text-slate-800 mb-1">
              {editingHotspotId ? 'Edit Titik Hotspot' : 'Tambah Titik Hotspot Baru'}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Koordinat — <strong>Pitch:</strong> {coords.pitch} | <strong>Yaw:</strong> {coords.yaw}
            </p>

            <form onSubmit={handleSaveHotspot} className="space-y-3 text-sm">
              <div>
                <label className="block font-medium text-slate-700 mb-1">Jenis Hotspot</label>
                <select
                  value={hsType}
                  onChange={(e) => setHsType(e.target.value as 'info' | 'scene')}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
                >
                  <option value="info">Titik Informasi / Sejarah (Info)</option>
                  <option value="scene">Tombol Pindah Ruangan / Lantai (Scene)</option>
                </select>
              </div>

              {hsType === 'scene' && (
                <div>
                  <label className="block font-medium text-slate-700 mb-1">Pilih Tujuan Ruangan / Lantai</label>
                  <select
                    required
                    value={hsTargetSceneId}
                    onChange={(e) => setHsTargetSceneId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
                  >
                    <option value="">-- Pilih Ruangan Tujuan --</option>
                    {scenes
                      .filter((s) => s.id !== activeScene?.id)
                      .map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.title_id}
                        </option>
                      ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block font-medium text-slate-700 mb-1">
                  {hsType === 'scene' ? 'Label Tombol Pindah' : 'Nama Objek / Judul Info'}
                </label>
                <input
                  type="text"
                  required
                  placeholder={hsType === 'scene' ? 'Contoh: Naik ke Lantai 2' : 'Contoh: Mesin Jahit Kuno'}
                  value={hsTextId}
                  onChange={(e) => setHsTextId(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
                />
              </div>

              {hsType === 'info' && (
                <div>
                  <label className="block font-medium text-slate-700 mb-1">
                    Keterangan / Sejarah Benda <span className="text-xs font-normal text-slate-400">(Opsional)</span>
                  </label>
                  <textarea
                    rows={4}
                    placeholder="Cerita singkat atau sejarah benda ini (boleh dikosongkan)..."
                    value={hsDescId}
                    onChange={(e) => setHsDescId(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-slate-800"
                  />
                </div>
              )}

              <p className="text-[11px] text-slate-400">
                *Versi Bahasa Inggris akan diterjemahkan secara otomatis saat disimpan.
              </p>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 bg-slate-200 text-slate-700 rounded-lg font-medium"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingHotspot}
                  className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg font-semibold disabled:opacity-50"
                >
                  {savingHotspot ? 'Menerjemahkan & Menyimpan...' : editingHotspotId ? 'Simpan Perubahan' : 'Simpan Hotspot'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}