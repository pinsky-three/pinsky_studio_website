// Run against the Apache container or the deployed site, after building.
import assert from 'node:assert/strict'
import {readdirSync} from 'node:fs'
import routes from '../src/relaunch/redirects.json' with {type: 'json'}

const origin = 'https://pinsky.studio'
const server = process.argv[2] || origin
async function redirect(path, target) {
  const response = await fetch(server + path, {method: 'HEAD', redirect: 'manual'})
  assert.equal(response.status, 301, path)
  assert.equal(response.headers.get('location'), origin + target, path)
}

for (const [path, target] of Object.entries(routes)) {
  const url = new URL('/' + target, origin)
  await redirect('/' + path, '/' + target)
  const query = '?utm_source=instagram&ref=a%2Bb'
  await redirect('/' + path + '/' + query, url.pathname + query + url.hash)
}
for (const prefix of ['/p/', '/en/p/']) {
  for (const id of readdirSync('dist' + prefix)) {
    await redirect(prefix + id, prefix + id + '/')
  }
}
await redirect('/en?drawing=5', '/en/?drawing=5')
await redirect('/index.html?gclid=demo', '/?gclid=demo')
await redirect('/en/work/hilbert/index.html', '/en/work/hilbert/')
console.log('Legacy redirects, campaign parameters, artwork IDs and English URL passed on ' + server)
