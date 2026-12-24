import { getImage } from 'astro:assets'
import type { ImageMetadata } from 'astro'

const images = import.meta.glob<{default: ImageMetadata}>('/public/art/*.jpg')

// Keep the archived JPEG as the original and serve appropriately sized previews to the gallery.
export async function preview(file: string) {
  const {default: src} = await images['/public/art/'+file]()
  const result = await getImage({
    src, widths: [480, 720, 960, 1440].filter(w=>w<=src.width), format:'webp', quality:89
  })
  return result.srcSet.attribute
}

export async function poster(file: string) {
  const {default: src} = await images['/public/art/'+file]()
  return (await getImage({src, format:'webp', quality:84})).src
}
