import type { APIRoute } from 'astro'
import { home, portfolio } from '../catalog'

export const GET: APIRoute = ({site}) => {
  const url = (path: string) => new URL(path, site).href.replaceAll('&', '&amp;')
  const pages = (['es', 'en'] as const).flatMap(lang => portfolio(lang).map(({path,item}) => {
    // Only artwork seen on the project page belongs in image search for that work.
    const images = item && 'images' in item ? item.images : []
    const media = images.map(({file}) =>
      `<image:image><image:loc>${url('/art/'+file)}</image:loc></image:image>`
    ).join('')
    return `<url><loc>${url(home(lang)+path)}</loc>${media}</url>`
  }))
  pages.push(`<url><loc>${url('/privacy/')}</loc></url>`)
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">
${pages.join('\n')}
</urlset>
`, {headers:{'Content-Type':'application/xml; charset=utf-8'}})
}
