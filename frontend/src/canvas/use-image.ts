import { useEffect, useState } from 'react'

export function useImage(url: string): HTMLImageElement | undefined {
  const [loaded, setLoaded] = useState<HTMLImageElement>()
  useEffect(() => {
    if (!url) return
    const image = new Image()
    image.onload = () => setLoaded(image)
    image.src = url
    return () => {
      image.onload = null
    }
  }, [url])
  return loaded?.getAttribute('src') === url ? loaded : undefined
}
