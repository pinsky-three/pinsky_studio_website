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

## Grid Deformations viewer

The tabletop and wall views share the same paper shader. The gallery shader adds the frame, glazing, mount and wall. Keep the camera projection in `gestures.ts` aligned with `paper.glsl` so a pinch stays centered on the selected mark.

Two local WebPs use [CC0 materials from Poly Haven](https://polyhaven.com/license). The wood grain comes from the grayscale diffuse map of [Natural Walnut Veneer](https://polyhaven.com/a/natural_walnut_veneer) by Jenelle van Heerden. The wall uses the OpenGL normal map of [Clay Plaster](https://polyhaven.com/a/clay_plaster) by Amal Kumar.

When checking mobile interactions, try a Story link such as `/3d/2/` and the inline gallery. Confirm the viewer still works after denying motion permission, that switching drawings retains the frame, and that comparing with the test photograph returns to the unframed second print.

### View on my wall

Choose **View in AR** directly from the tabletop or framed view to launch the selected framed print on supported phones. To share the wall preview, open `/3d/2/?wall=1` or `/en/3d/2/?wall=1`. Each drawing has a dedicated link. Desktop visitors get a QR code, and Instagram visitors can copy the same link to Safari or Chrome. Only a tap on the AR action launches Quick Look or Scene Viewer. The site's WhatsApp order is for the cotton print.

A3 paper (29.7 × 42 cm) and the sample frame (40 × 52 cm) are provisional. Dimensions in `src/relaunch/print/mount.json` are millimeters. After changing dimensions, crop, grain or scans, run `npm run build:ar` on macOS with `usdcat`, `usdzip` and `usdchecker` installed. Commit the generated models and QR codes in `public/art/ar` with the site. The deployment uses those files directly.

Verify vertical placement and scale against a measured rectangle on a real wall with Safari on iPhone and Chrome on an AR-capable Android. Check that returning to 3D preserves the drawing and order link.

## Deployment

Railway builds the Dockerfile from `main`. The build checks the generated HTML, local links, artwork records and social preview images. Only the static site and the Apache configuration are copied into the runtime image. Apache uses the public HTTPS origin for canonical redirects behind the proxy.

To test the redirect rules after deployment, run `node scripts/check-redirects.mjs`. Pass a local container URL as the first argument to test the image before release.
