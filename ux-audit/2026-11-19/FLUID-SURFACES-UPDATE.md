# Fluid surface interactions

Applied a shared interaction system to cards, buttons, panels, and form boxes across the homepage and service pages, including content added by navigation and dialogs.

- Cards gently follow the pointer, bend at the corners, and return with a damped spring.
- Buttons and panels use smaller movements. Form fields retain stable geometry for text entry.
- Glass highlights sit behind text and icons. Presses create a soft expanding ripple.
- Touch devices retain native scrolling and receive ripples without pointer tilt.
- Reduced-motion preferences disable the enhancement, including when the preference changes during a visit.
- Motion stops when settled, offscreen, or when the document is hidden. Event listeners and generated layers are cleaned up when disabled or unmounted.
- Existing component transforms, layouts, colors, and control actions are retained.

Implementation: `src/components/FluidSurfaces.jsx` and `FluidSurfaces.css`, mounted once by `src/App.jsx`. No new dependencies.

## Validation

- Production build passed.
- 30 site-wide interaction checks passed across all six routes, including service selection, package totals, forms, gallery navigation, AI controls, account dialogs, mobile navigation, and dynamic content.
- 28 card and motion checks passed, including all six reason cards, spring settling, reduced-motion changes, native touch swiping, and viewport widths from 320 to 1440 pixels.
- No browser runtime errors in either suite.
- Final light-mode card screenshot: `fluid-surfaces/why-cards-light.png`.

Checks use mocked API responses and intercepted WhatsApp actions; no real enquiries or account requests were submitted. Changes are local and have not been deployed.
