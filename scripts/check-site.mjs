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
