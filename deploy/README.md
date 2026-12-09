# VPS performance deployment

Build with Node 22.12+ (or a supported newer LTS) and upload the **contents of `dist/`** to your current website root:

```sh
npm ci
npm run build
```

The build generates content-hashed WebP images in several sizes. Originals are kept unchanged. Generated files in `public/media/`, `public/favicon.png`, and `src/data/imageManifest.json` are ignored by Git and recreated before development and production builds. The first build takes longer while images are encoded; subsequent builds reuse unchanged variants. Install dev dependencies on the build machine because Vite and Sharp are build tools. The VPS only needs the resulting static files.

Merge [nginx-performance.conf](./nginx-performance.conf) into the existing Nginx HTTPS server block, adapting the root and backend port. Replace matching existing locations rather than adding duplicates. Preserve your domain, certificate configuration, and other application-specific settings. Validate with `sudo nginx -t`, then reload with `sudo systemctl reload nginx`.

The configuration compresses JS/CSS/JSON, caches hashed assets for one year, refreshes HTML on each visit, and supports direct links to service pages. WebP files are already compressed. During updates, upload the new assets first and HTML last; retain previous hashed assets long enough for already-open browser tabs.

Production API requests now use the site's own `/api/` address by default, forwarded to the backend by Nginx. Local development still uses `http://localhost:8080`. If your API lives on a separate host, set `VITE_API_BASE_URL` before building and retain that API's existing cross-origin configuration.

After upload, check the browser Network panel with cache disabled: the home page should not request `.glb` models, the loading overlay should be absent, phone screens should show the bottom navigation, and photographs should use `/media/*.webp`. In the photography gallery, `-large-` images should be requested only when a visitor opens the photo viewer.

The source and local production build were checked here. No live VPS configuration or deployment was performed in this workspace.

## Temporary account visibility

Account controls and dialogs are hidden by default, including the navbar avatar/menu, profile/settings panels, and login/registration controls. The switch lives in `src/config/features.js`; disabled accounts also skip session requests, while public pages remain available.

To restore accounts, set `VITE_ENABLE_ACCOUNTS=true` before the production build and publish the resulting `dist/` files. On the VPS, run `VITE_ENABLE_ACCOUNTS=true npm run build`. This flag is read at build time.
