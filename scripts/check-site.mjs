// Run after npm run build, from the repository root. Requires Node 20+.
import assert from 'node:assert/strict'
import {existsSync, readFileSync, readdirSync} from 'node:fs'
const root = 'dist'
const read = path => readFileSync(root + path, 'utf8')
const pages = readdirSync(root, {recursive:true}).filter(f=>f.endsWith('index.html'))
const ids = [
  '685464e5-9d0f-4004-b3c7-a8f40c0f5962',
  '121608e8-3418-4a95-8b02-cba2a6d7602c',
  'fe5bb12f-29de-426a-ab42-6f6ec7ca8174'
]
for (const prefix of ['/','/en/']) {
  for (const [i,id] of ids.entries()) {
    const html=read(prefix+'p/'+id+'/index.html')
    assert.ok(html.includes('Conformal Twist Mapping ('+(i+1)+')'))
    assert.ok(html.includes('2025 · 50 × 50 cm') && html.includes('290 g'))
    assert.ok(html.includes('mailto:') && html.includes('subject='))
  }
  for (const work of ['hilbert','monotile','cyclic','deformations','llmca']) {
    assert.ok(read(prefix+'work/'+work+'/index.html').includes('<h1'))
  }
}
for (const file of pages) {
  const html=read('/'+file)
  const redirect = html.includes('http-equiv="refresh"')
  assert.ok(redirect || (html.match(/<h1\b/g)||[]).length===1, file)
  assert.ok(!html.includes('Artwork Title')&&!html.includes('placeholder-artwork'), file)
  const markup=html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, m=>m.split(">")[0]+">")
  const refs=[...markup.matchAll(/\s(?:src|href|poster)="([^"]+)"/g)].map(m=>m[1])
  for (const [,srcset] of markup.matchAll(/\ssrcset="([^"]+)"/g)) {
    for (const candidate of srcset.split(',')) refs.push(candidate.trim().split(/\s+/)[0])
  }
  for (const ref of refs) {
    const url=new URL(ref,'https://pinsky.studio/'+file)
    if (url.origin!=='https://pinsky.studio')continue
    const path=url.pathname+(url.pathname.endsWith('/')?'index.html':'')
    assert.ok(existsSync(root+path), file+' → '+path)
    if (url.hash) assert.ok(read(path).includes('id="'+url.hash.slice(1)+'"'),file+' → '+ref)
  }
  if(!redirect){
    const og=html.match(/property="og:image" content="([^"]+)"/)
    assert.ok(og && existsSync(root+new URL(og[1]).pathname),file+' share image')
  }
}
console.log('Checked '+pages.length+' HTML pages, static references, previews and six QR records.')

// The sitemap must contain every canonical page once and no redirected or campaign URLs.
const origin = 'https://pinsky.studio'
const sitemap = read('/sitemap.xml')
// The four expanded views per locale are alternate presentations of the series.
const viewerPages = pages.filter(file=>/^(en\/)?3d\/\d+\/index\.html$/.test(file))
assert.equal(viewerPages.length,8)
const canonicalPages = pages.filter(file=>!viewerPages.includes(file)&&!read('/'+file).includes('http-equiv="refresh"'))
const canonicalURLs = canonicalPages.map(file=>origin+'/'+file.slice(0,-'index.html'.length))
const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match=>match[1])
assert.deepEqual(listed.sort(), canonicalURLs.sort(), 'Sitemap coverage')
assert.ok(read('/robots.txt').includes('Sitemap: '+origin+'/sitemap.xml'))
const descriptions = new Set()
for (const file of canonicalPages) {
  const html = read('/'+file)
  const path = '/'+file.slice(0,-'index.html'.length)
  const url = origin+path
  assert.ok(html.includes('rel="canonical" href="'+url+'"'),file+' canonical')
  assert.ok(!html.includes('noindex'),file+' indexability')
  if (path==='/privacy/') continue

  const es = path.replace(/^\/en\//,'/')
  const en = '/en'+es
  for (const [lang, alternate] of Object.entries({es, en, 'x-default':es})) {
    assert.ok(html.includes('hreflang="'+lang+'" href="'+origin+alternate+'"'),file+' alternate '+lang)
  }
  const json = html.match(/<script type="application\/ld\+json">([^<]+)<\/script>/)
  assert.ok(json,file+' JSON-LD')
  const graph = JSON.parse(json[1])['@graph']
  const artist = graph.find(o=>o['@type']==='Person')
  assert.equal(artist.name,'Bregy Malpartida')
  assert.equal(artist.alternateName,'Pinsky Three')
  const page = graph.find(o=>o['@id']===url+'#page')
  assert.equal(page.inLanguage, path===en?'en':'es')
  assert.ok(page.description && !descriptions.has(page.description),file+' unique description')
  descriptions.add(page.description)
  const entity = graph.find(o=>o['@id']===page.mainEntity['@id'])
  if (es==='/') {
    assert.equal(page['@type'],'ProfilePage')
    assert.equal(entity,artist)
    for (const part of page.hasPart) assert.ok(listed.includes(part.url))
    continue
  }
  assert.equal(entity.creator['@id'],artist['@id'])
  assert.equal(entity['@id'],origin+es+'#work')
  if (es.startsWith('/p/')) {
    assert.equal(entity.identifier,es.split('/')[2])
    assert.equal(entity.image,undefined,'The process example is not a photo of the piece')
  } else {
    for (const image of entity.image) {
      assert.ok(html.includes(new URL(image).pathname))
      assert.ok(sitemap.includes('<image:loc>'+image+'</image:loc>'))
    }
  }
  if (html.includes('<video')) {
    assert.equal(entity['@type'],'VideoObject')
    assert.ok(entity.duration && Date.parse(entity.uploadDate) && entity.thumbnailUrl)
    assert.ok(html.includes(new URL(entity.contentUrl).pathname))
  } else assert.equal(entity['@type'],'VisualArtwork')
}
console.log('Verified',listed.length,'canonical URLs and',descriptions.size,'localized artist and artwork graphs.')

// Print numbers must map to the same art, static proof and inquiry in either language.
for (const lang of ['/', '/en/']) {
  const path=lang+'work/grid-deformations/'
  const page=read(path+'index.html')
  assert.ok(read(lang+'index.html').includes('href="'+path+'"'))
  assert.ok(page.includes('= grid_deformations(4)') && page.includes('/art/grid-test-print.webp'))
  const choices=[...page.matchAll(/<a [^>]*data-proof="[^"]+"[^>]*>/g)]
  assert.equal(choices.length,4)
  choices.forEach(([tag],i)=>{
    const n=i+1
    const link=origin+path+'?print='+n
    assert.ok(tag.includes('data-url="'+link+'"'))
    const viewer=lang+'3d/'+n+'/'
    assert.ok(tag.includes('data-viewer="'+origin+viewer+'"'))
    const story=read(viewer+'index.html')
    assert.ok(story.includes('data-viewer-entry="'+n+'"'))
    assert.ok(story.includes('rel="canonical" href="'+origin+path+'"'))
    assert.ok(story.includes('property="og:url" content="'+origin+viewer+'"'))
    assert.ok(story.includes('property="og:image" content="'+origin+'/art/grid-'+n+'.jpg"'))
    assert.ok(story.includes('src="/art/proof-'+n+'.webp"'))
    assert.ok(story.match(/<a [^>]*aria-current="true"[^>]*>/)?.[0].includes('data-url="'+link+'"'))
    assert.ok(tag.includes('href="/art/grid-'+n+'.jpg"'))
    assert.ok(tag.includes('data-proof="/art/proof-'+n+'.webp"'))
    assert.ok(existsSync(root+'/art/proof-'+n+'.webp'))
    const draft=new URL(tag.match(/data-order="([^"]+)"/)[1].replace(/&(?:amp|#38);/g,'&'))
    assert.equal(draft.protocol,'mailto:')
    assert.ok(draft.searchParams.get('subject').includes('grid_deformations(4)'))
    assert.ok(draft.searchParams.get('body').includes(link))
  })
}
console.log('Verified four print choices, links and email drafts in each language.')

// Some system fonts render Unicode navigation arrows as coloured emoji.
for(const file of canonicalPages){
  const body=read('/'+file).split('<body')[1].replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'')
  assert.doesNotMatch(body,/[\u2190-\u2199\u21ba]/u, file+' navigation should use SVG')
}
for(const prefix of ['/', '/en/']){
  const page=read(prefix+'index.html')
  for(let n=1;n<=4;n++){
    assert.ok(page.includes('href="'+prefix+'work/grid-deformations/?print='+n+'"'))
    assert.ok(page.includes('/art/deformations-'+n+'.jpg'))
  }
}
