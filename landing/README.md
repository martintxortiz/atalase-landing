# Atalase landing site

Astro generates static HTML for the homepage, product pages, placeholders, and 404. Tailwind CSS handles layout. Small TypeScript modules control navigation, scroll effects, and video playback. The build uses local fonts and media.

## Local development

Use Node.js 22.12 or newer and npm. Run these commands from the directory containing `astro.config.mjs`.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Astro picks another port if 3000 is in use.

## Production

```sh
npm run check
npm run build
npm start
```

The build writes to `dist/`. The production server accepts `PORT` and `HOST`, defaulting to port 3000 on all interfaces. It serves extensionless page URLs, compresses text responses, supports video range requests, and applies redirects, response headers, and the custom 404. Use `npm start` to test these production settings. The Dockerfile runs the same server.

## Editing the site

- The homepage lives in `src/pages/index.astro`. Its sections live in `src/components/`.
- Product details and shared links live in `src/lib/site.ts`. The two product pages and the placeholder routes share `src/pages/[page].astro`. The feature sections on `/praxis` live in `src/components/PraxisFeatures.astro`.
- The documentation lives in `src/pages/docs.md`, with its layout in `src/layouts/Docs.astro`. Its level 2 headings become the links beside the page. Update it when the device library in the Praxis repository changes.
- Only the homepage, the products and the documentation are indexed. Update the page metadata and `src/pages/sitemap.xml.ts` when publishing a placeholder.
- Put downloadable assets in `public/` and responsive screenshots in `src/assets/`. The social preview cards are static PNGs under `public/`, `public/praxis/`, and `public/logos/`.
- Files in `public/media/` are cached for a year. Give replacements new filenames and update their references.
- Keep raw exports, browser profiles, and private files out of `public/`. Astro copies everything in that directory into the build.
