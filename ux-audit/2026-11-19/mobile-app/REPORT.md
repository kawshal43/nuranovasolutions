# Readability, service recaps, and mobile app refinements

Removed the site-wide pointer-driven surface effect. Content cards and panels no longer tilt, scale, or apply filters on hover. Service cards also render at their native size instead of scaling during scrolling. Hover feedback uses borders and colour; the text remains stationary. Service-card titles, body copy, and action colours have stronger contrast.

All five service cards now include a short recap and three specific things visitors will find on the corresponding page. Titles and Explore service actions are real links. Enquire opens the relevant service enquiry section; education enquiries reach the main contact section. Deep links wait for asynchronously loaded content, including when a service chunk is delayed.

Phone and tablet layouts through 1023px use a persistent bottom bar and header, contextual page titles, and a back-to-services button. This includes phone landscape layouts. Service section links and package filters use scrollable, readable tabs. Phone cards use a single column, text is larger, interactive controls have at least 44px touch height, and form fields use 16px text. Login, registration, and profile dialogs fit the available viewport as scrollable sheets. The bottom navigation hides while a software keyboard reduces the visible viewport, and returns when it closes.

Decorative surface motion is removed, mobile reveal animations are disabled, and existing responsive images and lazy-loaded service pages remain in use. This provides app-style navigation and controls; no offline cache or installable PWA was added.

## Verification

- Production build passed.
- Existing frontend checks passed for all six pages at 320, 390, 768, and 1440px, including themes, gallery loading, keyboard navigation, bottom links, and no horizontal overflow.
- Additional touch-device checks passed for all six pages at 320×694 and 900×390, including touch-target sizes and persistent navigation.
- Desktop hover checks passed on every page in light and dark themes: card position, size, rotation, scale, and filters remain unchanged on hover.
- All service recaps and links, back navigation, project and package selection, AI tabs, login/register/profile screens, and deliberately delayed enquiry deep links passed.
- Keyboard-aware bottom-navigation logic was checked with a simulated reduced visual viewport. Physical device keyboards were not available in this desktop browser environment.
- No browser JavaScript errors were recorded. Backend responses were mocked; authentication writes, enquiries, and live VPS deployment were not performed.

See `checks.json`, `service-cards-final.png`, `ai-controls-final.png`, and `photography-enquiry-final.png` in this directory. The scripts are `../verify-mobile-app.mjs` and `../verify-performance-mobile.mjs`. Deployment instructions remain in [deploy/README.md](../../../../deploy/README.md).
