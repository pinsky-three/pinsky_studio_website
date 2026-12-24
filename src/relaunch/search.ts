import {email, home, instagram, portfolio, text, type Language, type Project, type Sheet} from './catalog'

type Work = Project | Sheet
export function snippet(lang: Language, item?: Work) {
  const t = text(lang)
  if (!item) return {
    title: t('Pinsky Three · Bregy Malpartida, artista computacional en Lima',
             'Pinsky Three · Bregy Malpartida, computational artist in Lima'),
    description: t(
      'Pinsky Three es Bregy Malpartida, artista computacional en Lima, Perú. Explora su arte generativo, videos y dibujos con plóter sobre papel.',
      'Pinsky Three is Bregy Malpartida, a computational artist in Lima, Peru. Explore his generative art, videos and pen plotter drawings on paper.'
    )
  }
  if ('images' in item) return {
    title: item.title+' · '+item.medium+' · Pinsky Three',
    description: item.description
  }
  return {
    title: item.title+t(' · Dibujo con plóter', ' · Pen plotter drawing')+' · Pinsky Three',
    description: t(
      'Dibujo con plóter de Bregy Malpartida, 2025. Tinta sobre papel, 50 × 50 cm. ',
      'Pen plotter drawing by Bregy Malpartida, 2025. Ink on paper, 50 × 50 cm. '
    )+item.motif+t(' Solicita una foto.', ' Request a photo.')
  }
}

// Web pages have localized URLs. The person and the works retain one identity in both languages.
export function structuredData(canonical: URL, lang: Language, item?: Work) {
  const t = text(lang)
  const absolute = (path: string) => new URL(path, canonical).href
  const asset = (file: string) => absolute('/art/'+file)
  const {title, description} = snippet(lang, item)
  const artist = {
    '@type': 'Person', '@id': absolute('/#artist'), name: 'Bregy Malpartida',
    alternateName: 'Pinsky Three', url: absolute('/'), sameAs: [instagram], email,
    jobTitle: t('Artista computacional', 'Computational artist'),
    workLocation: {
      '@type': 'Place', name: 'Pinsky Studio',
      address: {'@type':'PostalAddress', addressLocality:'Lima', addressCountry:'PE'}
    }
  }
  const creator = {'@id': artist['@id']}
  const site = {
    '@type':'WebSite', '@id':absolute('/#website'), name:'Pinsky Three',
    url:absolute('/'), inLanguage:['es','en'], creator
  }
  const page = {
    '@type': item ? 'WebPage' : 'ProfilePage', '@id':canonical.href+'#page',
    url:canonical.href, name:title, description, inLanguage:lang, isPartOf:{'@id':site['@id']}
  }
  const graph: object[] = [site, artist]
  if (!item) {
    const works = portfolio(lang).filter(entry=>entry.item).map(({path, item})=>({
      '@type':'WebPage', url:absolute(home(lang)+path), name:item?.title
    }))
    graph.push({...page, mainEntity:creator, hasPart:works})
  } else {
    const path = canonical.pathname.replace(/^\/en\//, '/')
    const id = absolute(path+'#work')
    const work = {
      '@id':id, name:item.title, url:canonical.href, description, creator,
      mainEntityOfPage:{'@id':page['@id']}
    }
    graph.push({...page, mainEntity:{'@id':id}})
    if ('images' in item) {
      const images = item.images.map(image=>asset(image.file))
      const details = item.id==='grid-deformations'
        ? {alternateName:'grid_deformations(4)',artworkSurface:t('Papel de algodón','Cotton paper'), artMedium:t('Impresión','Print')}
        : {dateCreated:'2024', sameAs:'https://www.instagram.com/p/'+item.shortcode+'/'}
      const project = {...work, image:images, ...details}
      graph.push(item.video && 'uploaded' in item ? {
        ...project, '@type':'VideoObject', thumbnailUrl:images[0],
        uploadDate:item.uploaded, duration:item.duration, contentUrl:asset(item.video), encodingFormat:'video/mp4'
      } : {...project, '@type':'VisualArtwork', artist:creator, artform:item.medium})
    } else {
      // The Axioms illustration on these pages is a process example shared by all three records.
      const side = {'@type':'QuantitativeValue', value:50, unitCode:'CMT'}
      graph.push({
        ...work, '@type':'VisualArtwork', identifier:item.id, artist:creator, dateCreated:'2025',
        artform:t('Dibujo con plóter','Pen plotter drawing'),
        artMedium:t('Tinta pigmentada de archivo','Archival pigment ink'),
        artworkSurface:t('Papel de 290 g','290 g paper'), width:side, height:side
      })
    }
  }
  return JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')
}
