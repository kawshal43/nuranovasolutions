# Performance and mobile improvements

The requested plan was to remove the startup wait, serve smaller photos, fix the capability-label bubbles, simplify phone rendering, and replace the hamburger with bottom navigation. All five changes are implemented in the existing checkout, preserving the earlier workspace changes.

## Changes

- Removed the application-wide loading overlay and its preload of every image and 3D model. The page renders immediately.
- Split service pages into route-specific JavaScript and CSS chunks. The home page does not download the photography or learning application code.
- Added an incremental Sharp build step that creates hashed WebP images at multiple widths. Images select a size using `srcset` and `sizes`; below-the-fold images are lazy loaded. Source originals remain intact.
- Stopped the photography lightbox from downloading a large image while closed. Full-view images mount when opened and unmount on close.
- Removed the fluid effect from capability labels, restricted label CSS to direct children, and removed their decorative rings and shadows. Nested decorative spans had inherited the outer pill styling.
- Added a fixed mobile bottom bar with Home, Services, About, and Contact, active section feedback, keyboard focus styling, 44px minimum touch targets, and safe-area spacing. Removed the hamburger and mobile menu dialog. Service-page Contact links continue to reach their local enquiry forms.
- Disabled floating decorative images, surface tracking, glass blur, and decorative animation on mobile. Service cards no longer run endless idle animation frames on desktop. Reduced-motion settings are respected.
- Removed duplicate Google Fonts imports. Fixed the duplicate Contact section ID on the footer.
- Defaulted production API calls to the site's own `/api/` path. Added an adaptable Nginx configuration for API proxying, SPA fallback, compressed text assets, and immutable hashed-asset caching.

## Verification

`npm run build` passed. Browser checks passed on all six routes at 320, 390, 768, and 1440px. Further checks covered bottom navigation, active sections, navigation across pages, gallery loading, photo-viewer keyboard navigation, dark mode, reduced motion, and the corrected capability labels. No browser JavaScript errors or missing static assets were recorded. API responses were mocked for these frontend checks; live backend behavior was not tested.

Local mobile-preview measurements:

| Measurement | Before | After |
| --- | ---: | ---: |
| Initial same-origin response bodies | 8,976,953 bytes | 157,493 bytes |
| Initial same-origin requests | 33 | 8 |
| Initial 3D model requests | 2 | 0 |
| Initial service-page code requests | Included in entry bundle | 0 |

This is a **98.2% reduction in the measured initial payload**. Browser-native lazy loading, caching, viewport, and device pixel density affect the exact result. These figures describe local preview checks, not a live VPS speed guarantee. The measurement excludes third-party font traffic; it includes the tiny mocked session response.

See `before.json`, `after.json`, `checks.json`, and the screenshots in this directory. The check script is `../verify-performance-mobile.mjs`, using the same local Playwright tooling as the existing audit scripts.

## Deployment

The generated production output is in `dist/`. Follow [the VPS deployment guide](../../../../deploy/README.md) to upload it and configure caching/compression. No live VPS access, server configuration, or publication was performed.
