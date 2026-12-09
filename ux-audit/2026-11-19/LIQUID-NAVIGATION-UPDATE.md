# Liquid-glass navigation

Rebuilt the top navigation as a floating glass bar with layered blur, specular edges, pointer-position highlights, and a refractive lens that slides and gently deforms between links. Text stays on a separate, sharp layer. Dark mode has a readable white brand mark and its own glass palette. Reduced-motion and supported reduced-transparency preferences have fallbacks.

Navigation now uses document positions for the homepage sections and client-side routing instead of document reloads. Services stays active on service pages; Contact reaches the current service's enquiry section where available. Education uses the main contact section. Browser Back and manual scrolling update the active state correctly.

The mobile menu uses a native modal dialog: hidden links cannot receive focus, keyboard focus stays inside while open, Escape/outside clicks close it, and scrolling/focus restore afterward. It closes on transition to a desktop viewport.

Account controls retain profile, settings, help, sign out, and administrator workspace actions. The popup fits narrow screens and scrolls on short screens. Failed sign out shows a recoverable error.

## Validation

- Production build passes.
- 60 interaction/content checks pass.
- 96 layout scenarios pass: homepage and five service pages, two themes, and widths 320, 390, 768, 839, 840, 1024, 1440, and 2560 pixels.
- 14 automated navigation WCAG A/AA scenarios report zero violations; this is not full assistive-technology certification.
- No browser runtime errors. Pointer highlights, liquid movement, and reduced-motion behaviour verified.
- Account tests use intercepted API fixtures, including successful/failed sign out. No real account action was performed.

## Supplied reference refinement

The reference introduced a glass capsule with an upper reflection, a lower glow, and an active dot. Subsequent corrections make it compact, neutral, and theme-aware: pearl glass with dark labels in light mode, and charcoal glass with white labels in dark mode. Cyan tint and glow have been replaced with subtle grey highlights. Mobile selection uses the corresponding theme treatment. Page navigation behaviour is unchanged.

The refinement passes a production build, 32 viewport/theme/account layout checks, automated navigation accessibility checks, contact scroll-offset verification, and mobile menu verification.

Current desktop dimensions: 1080 × 70 px for the outer bar and 400 × 56 px for the navigation capsule. The correction passes the production build, 32 viewport/theme/account layout checks, light/dark automated accessibility checks, and service-contact scroll-offset verification.

Desktop logo and right controls now have equal 37 px insets, with the logo centred vertically. Mobile padding is also balanced. The neutral/alignment update passes the production build, 32 layout combinations, and automated navigation accessibility checks in both themes.

[Light mode](liquid-navigation/neutral-alignment/header-light.png) · [Dark mode](liquid-navigation/neutral-alignment/header-dark.png) · [Current checks](liquid-navigation/neutral-alignment/checks.json) · [Interaction checks](liquid-navigation/checks.json)

This update changes the shared navigation component and its styles. It is local and has not been deployed.

## Scroll direction

Scrolling down slides the bar up out of view; scrolling up brings it back down into view. It stays visible at the page top, during navigation, and while menus or keyboard controls are being used. A small direction threshold prevents jitter. The animation respects reduced motion and does not change the page's reserved header space.

The production build and [scroll verification](liquid-navigation/scroll-direction/checks.json) pass: homepage plus all five services on desktop and mobile, stable layout during theme changes, keyboard reveal, menu pinning, animated transitions, and service-contact offsets.

## Latest reference alignment

The latest supplied reference replaces the floating outer capsule with a full-width header. The header is now 65 px tall with a centred 1152 px content area, the brand at the left edge, four evenly spaced links near the centre, and a 62 x 36 px theme switch at the right. The enclosing capsule around all four links and the active dot are removed; the existing fluid lens, refraction, pointer highlight, and soft button response remain. Light mode retains pearl glass and dark mode retains the subdued charcoal treatment.

On narrow screens the full-width header keeps 44 px controls and the accessible mobile menu. Existing scroll direction, section highlighting, service contact links, and account actions are retained.

The production build, all 60 navigation checks, 96 route/theme/viewport layouts, 14 automated accessibility scenarios, and 12 desktop/mobile scroll scenarios pass. API actions were intercepted with test fixtures. Screenshots: [dark](navbar-reference-alignment/dark-desktop.png) and [light](navbar-reference-alignment/light-desktop.png). These dimensions supersede the earlier floating-bar dimensions above.
