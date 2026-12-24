// Railway terminates TLS before Apache. Keep directory redirects on the public HTTPS origin.
import routes from '../src/relaunch/redirects.json' with { type: 'json' }
const origin = 'https://pinsky.studio'
console.log(`ServerName ${origin}:443
UseCanonicalName On
<Directory "/usr/local/apache2/htdocs">
    Options -Indexes
</Directory>
LoadModule rewrite_module modules/mod_rewrite.so
RewriteEngine On`)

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
