export function extractCoordsFromGmapsUrl(url: string): { lat: number; lng: number } | null {
  if (!url) return null;

  // Pola 1: .../@-6.924823,106.924194,17z...
  const atMatch = url.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (atMatch) {
    return { lat: parseFloat(atMatch[1]), lng: parseFloat(atMatch[2]) };
  }

  // Pola 2: ...!3d-6.924823!4d106.924194...
  const dataMatch = url.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (dataMatch) {
    return { lat: parseFloat(dataMatch[1]), lng: parseFloat(dataMatch[2]) };
  }

  // Pola 3: ...?q=-6.924823,106.924194 atau query=-6.924823,106.924194
  const queryMatch = url.match(/[?&](?:q|query|ll)=(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (queryMatch) {
    return { lat: parseFloat(queryMatch[1]), lng: parseFloat(queryMatch[2]) };
  }

  return null;
}