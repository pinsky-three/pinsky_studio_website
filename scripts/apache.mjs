// Railway terminates TLS before Apache. Keep directory redirects on the public HTTPS origin.
import routes from '../src/relaunch/redirects.json' with { type: 'json' }
const origin = 'https://pinsky.studio'
console.log(`ServerName ${origin}:443
UseCanonicalName On
AddType model/vnd.usdz+zip .usdz
AddType model/gltf-binary .glb
<Directory "/usr/local/apache2/htdocs">
    Options -Indexes
</Directory>
<Location "/art/">
    Header set Cache-Control "public, max-age=86400"
</Location>
<Location "/_astro/">
    Header set Cache-Control "public, max-age=31536000, immutable"
</Location>
LoadModule deflate_module modules/mod_deflate.so
AddOutputFilterByType DEFLATE text/html text/plain text/css application/javascript text/javascript application/xml image/svg+xml
LoadModule rewrite_module modules/mod_rewrite.so
RewriteEngine On
# Only normalize explicitly requested index files, never Apache's internal directory lookup.
RewriteCond %{THE_REQUEST} " /[^? ]*index[.]html[? ]"
RewriteRule "^/([a-z0-9/-]*/)?index[.]html$" "${origin}/$1" [R=301,L]`)

// Use the same destinations as the static HTML fallbacks.
for (const [path, target] of Object.entries(routes)) {
  const rule = `RewriteRule "^/${path}/?$"`
  if (target.startsWith('#')) {
    // Apache would otherwise append tracking parameters after the fragment.
    console.log('RewriteCond %{QUERY_STRING} !^$')
    console.log(`${rule} "${origin}/?%{QUERY_STRING}${target}" [R=301,NE,L]`)
  }
  console.log(`${rule} "${origin}/${target}" [R=301,NE,L]`)
}
