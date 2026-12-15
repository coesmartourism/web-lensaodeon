'use server'

export async function translateIdToEn(text: string): Promise<string> {
  const cleanText = text?.trim()
  if (!cleanText) return ''

  try {
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=id&tl=en&dt=t&q=${encodeURIComponent(
      cleanText
    )}`
    const res = await fetch(url, { cache: 'no-store' })
    if (!res.ok) return cleanText

    const data = await res.json()
    // Gabungkan seluruh potongan kalimat hasil terjemahan
    const translated = data[0]?.map((item: any) => item[0]).join('') || cleanText
    return translated
  } catch (error) {
    console.error('Auto-translate gagal, memakai teks asli:', error)
    return cleanText
  }
}