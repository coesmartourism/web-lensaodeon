import { createClient } from './supabase'

export async function uploadMediaFile(file: File, folder: 'thumbnails' | 'models' | 'panoramas') {
  const supabase = createClient()
  
  // Buat nama file unik agar tidak tertimpa
  const fileExt = file.name.split('.').pop()
  const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileExt}`

  const { error: uploadError } = await supabase.storage
    .from('lensa-odeon-media')
    .upload(fileName, file)

  if (uploadError) {
    throw new Error(`Gagal upload file: ${uploadError.message}`)
  }

  // Ambil URL publik file yang baru diupload
  const { data } = supabase.storage
    .from('lensa-odeon-media')
    .getPublicUrl(fileName)

  return data.publicUrl
}