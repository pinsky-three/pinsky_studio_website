# Pinsky Three

The artist portfolio at [pinsky.studio](https://pinsky.studio/). Astro builds Spanish pages at the root and English pages under [`/en/`](https://pinsky.studio/en/).

## Local development

Use Node 24 and run `npm ci` followed by `npm run dev`. To check the production build locally, run

```sh
npm run build
node scripts/check-site.mjs
npm run preview
```

## Editing the site

- `src/relaunch/catalog.ts` contains the projects, artwork records, bilingual descriptions and contact details. Keep existing artwork IDs stable because the printed QR codes link to these paths.
- `src/relaunch/pages` contains the active routes. Astro's `srcDir` selects this tree. The older components and pages in `src` are retained for reference.
- `public/art` holds the original images and videos. The homepage uses responsive WebP previews generated during the build.
- `src/relaunch/search.ts` supplies localized metadata and structured data. The sitemap uses the same portfolio entries as the page generator. Include the original publication time and duration for each video.
- `src/relaunch/redirects.json` maps legacy URLs to their current destinations. Astro creates static fallback pages. The production container generates HTTP 301 rules from the same map.

## Deployment

Railway builds the Dockerfile from `main`. The build checks the generated HTML, local links, artwork records and social preview images. Only the static site and the Apache configuration are copied into the runtime image. Apache uses the public HTTPS origin for canonical redirects behind the proxy.

To test the redirect rules after deployment, run `node scripts/check-redirects.mjs`. Pass a local container URL as the first argument to test the image before release.
