# Service pages update

Updated Software & Web Solutions, Design & Media, and Education & Tutorials to follow the photography page's visual direction: rounded glass cards, blue/violet accents, clear typography, soft shadows, responsive layouts, and reduced-motion support.

Software and design now have service choices, useful scope details, deliverables, a clear process, FAQs, and an enquiry that carries the selected service into WhatsApp. No prices, client projects, or business results have been invented.

All embedded software website previews, project links, fullscreen preview code, and their data/styles are removed. Removing the unused 3D preview renderer from the page dependency path also reduces the production JavaScript bundle from approximately 1,347 kB to 466 kB.

Product & Marketing is removed from the catalog, homepage cards, footer, service imagery references, and advertised capabilities. Its old URL falls back to the homepage. Footer service links now follow the active five-service catalog.

Education retains the existing account, course, lesson, and administration integrations. The refreshed public page provides browsing, search, and category filters; empty and failed course requests have appropriate messages and retry behaviour. Login has Escape, focus containment, focus restoration, and scroll locking. Account surfaces use the same theme palette.

Digital & AI Creations and Bloom Capture's photography design are retained. Homepage layout, navigation, and existing service card designs remain intact.

## Verification

- Production build passes.
- 45 content/interaction checks pass, including removal of the old page, no preview website requests, service selection, enquiry contents, course filtering, login/registration, retry, empty states, and photography/AI regressions.
- 48 layout scenarios pass: three updated services, light/dark themes, and widths 320, 360, 390, 768, 1024, 1440, 1920, and 2560 pixels.
- 13 automated WCAG A/AA scenarios report no violations on the new page surfaces and login dialog. This is not a full assistive-technology certification.
- Account/profile layouts were additionally checked on mobile and desktop in both themes; no account write or destructive action was performed.
- Course and account checks use browser-intercepted test data. No production authentication, database changes, or WhatsApp messages were sent.

[Software](service-pages/software-light-1440.png) · [Design](service-pages/design-light-1440.png) · [Education](service-pages/education-light-1440.png) · [Detailed checks](service-pages/checks.json)

Changes are local; no deployment was performed.
