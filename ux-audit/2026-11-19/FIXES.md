> Historical record: this implementation was rejected and reverted. The original design is restored. See [current restoration note](REDESIGN-REVERTED.md). Only Bloom Capture photography, branding, and the confirmed contact number are current changes.

# UI/UX fixes — implementation and verification

Updated 19 November 2026. This is the resolution record for the [original 66-finding audit](REPORT.md). The original report and before screenshots remain historical evidence.

The local implementation addresses the 66 findings through repairs, design changes, or removal of misleading demo interactions. This does not claim that SMTP or production hosting has been configured: those need the site owner's server settings. No deployment or external test email was sent.

The confirmed public telephone and WhatsApp number is **+94 76 330 7535**.

## Validation

- Production build and ESLint pass.
- 30 production route/viewport/theme scenarios: zero detected axe-core violations, runtime errors, broken images, duplicate IDs or horizontal overflow. This is automated checking, not a full screen-reader/browser certification.
- 39 interaction checks pass, covering menus, dialogs, nested confirmations, package context, contact success/failure/HTML fallback, course retries, reduced motion and user-activated film playback. Frontend API responses are mocked; no real account is deleted.
- 10 backend tests pass: four existing application integration tests and six enquiry transport/validation/failure/rate-limit tests. Tests use isolated H2 and a mocked mail sender.
- Static metadata and display-image existence checks pass.
- Main JavaScript changed from 1,296.09 kB to about 265.66 kB minified. Original and final values refer to the main bundle, not every lazy-loaded route combined.
- New supplied photography collections remain intact. Build preparation creates display derivatives; the 36 current photographs total about 48.0 MB as originals and 2.2 MB as preview derivatives. The gallery initially shows six per session and loads larger views on demand.

## Preview evidence

[Desktop](after/desktop-top.png) · [Mobile](after/mobile-top.png) · [320 px contact](after/contact-small.png) · [Dark software page](after/software-dark-top.png) · [Photography](after/photography-top.png)

[Page verification](after/verification.json) · [Interaction results](after/interactions.json)

## Required server settings

1. Configure the SMTP sender and recipient, then enable CONTACT_EMAIL_ENABLED. Until then the enquiry API truthfully returns unavailable; messages are kept in the form and email/WhatsApp alternatives work. SMTP transport acceptance is tested with a mock; a live mailbox receipt is still a deployment check.
2. Configure the production API proxy or VITE_API_BASE_URL, and set the existing backend origin/database/authentication settings for that deployment.
3. Supply VITE_SITE_URL before the final deployment build for absolute canonical/share URLs and sitemap generation.

See [README](../../README.md) and [.env.example](../../.env.example) for exact settings. Automated password recovery is not claimed: the login screen provides a supported recovery contact.

## Finding-by-finding changes

| Finding | Status | Implementation |
| --- | --- | --- |
| F01 | Implemented; SMTP configuration required | Replaced demo alert with validated POST /api/contact, SMTP delivery, transport error handling, field retention and email/WhatsApp recovery. |
| F02 | Addressed | Centralized public contact details and applied the user-confirmed +94 76 330 7535 to phone and WhatsApp. |
| F03 | Addressed | Replaced local footer fragments with links to the home page sections; native cross-route navigation works. |
| F04 | Addressed | Every website tier now has an enquiry action that carries the package and price into the form. |
| F05 | Addressed | Scroll spy now compares viewport positions in document order, without prematurely highlighting Services on Home. |
| F06 | Addressed | Contact has a unique ID; the footer uses site-footer. |
| F07 | Addressed | Removed the simulated public comment feed and its hardcoded named comment. |
| F08 | Addressed | Removed the nonpersistent like/reply interaction with the demo comment feed. |
| F09 | Addressed | Replaced inert social labels with the existing LinkedIn and GitHub destinations. |
| F10 | Addressed | Added working Privacy and Project terms pages. |
| F11 | Addressed | Footer service names now link to their service routes. |
| F12 | Addressed | Phone and email are actionable tel/mailto links; WhatsApp is explicit and consistent. |
| F13 | Addressed | Removed iframe-only portfolio previews. Verified public sites open directly; access-protected POS offers a contextual demonstration request. Removed the unrelated Class link. |
| F14 | Addressed | Unknown routes and invalid service slugs have clear explanations and recovery actions. |
| F15 | Addressed | Course failures, loading and true empty states are separate; Retry can recover without a reload. |
| F16 | Addressed | Closed mobile navigation is unmounted and cannot receive keyboard focus. |
| F17 | Addressed | Mobile navigation uses a native modal with explicit keyboard containment, Escape and focus restoration. |
| F18 | Addressed | Auth, profile and nested account confirmation dialogs share accessible modal behavior. |
| F19 | Addressed | Photo viewer receives and contains focus, supports Escape, restores its trigger and adds previous/next controls. The old portfolio lightbox was removed. |
| F20 | Addressed | The header brand is a named home link. |
| F21 | Addressed | Contact fields have persistent associated labels, autocomplete, required indicators and length constraints. Demo comment inputs were removed. |
| F22 | Addressed | About copy renders as real accessible text immediately; invalid paragraph labeling and hidden content were removed. |
| F23 | Addressed | Replaced the malformed list/pill navigation with valid labeled nav landmarks. |
| F24 | Addressed | All page content sits inside one main landmark, with a visible-on-focus skip link. |
| F25 | Addressed | Landing section and footer headings use a consistent hierarchy, with one primary page heading. |
| F26 | Addressed | Website category buttons expose their selected state with aria-pressed. |
| F27 | Addressed | Photography categories use simple pressed filter buttons rather than an incomplete ARIA tab implementation. |
| F28 | Addressed | Theme text, surfaces and controls use contrast-tested shared tokens. No automated accessibility violations were detected in the final 30 page scenarios. |
| F29 | Addressed | Software, creative and education pages use theme-aware text, controls and surfaces. |
| F30 | Addressed | The brand mark has a readable reversed appearance in dark mode. |
| F31 | Addressed | Removed the global aurora background; introduced quiet neutral surfaces and a restrained green accent. |
| F32 | Addressed | Replaced repeated glossy cards/pills with flat service rows, modest borders and a small set of surface roles. |
| F33 | Addressed | Unified Inter typography, spacing, buttons, containers and theme tokens; photography retains a controlled serif accent. |
| F34 | Addressed | Replaced floating stock-style illustrations with real project previews, photographs and creator material. |
| F35 | Addressed | Selected work appears directly after the hero, with links to real web and photography examples. |
| F36 | Addressed | Hero explicitly names Websites, Software and Visual stories, with readable supporting copy and location. |
| F37 | Addressed | Replaced generic Explore More and duplicated Contact/Learn More pairs with descriptive actions. |
| F38 | Addressed | Removed repeated animated heroes, generic reasons and comment feed; condensed service pages, added clear section navigation and compact mobile package details. |
| F39 | Addressed | The hero heading is real responsive text at every breakpoint. |
| F40 | Addressed | About identifies Ashinshana Kawshal using the already-linked public portfolio, with a portrait, role and portfolio link. |
| F41 | Addressed | Packages are their own navigable section, linked from relevant software content. |
| F42 | Addressed | Pricing clarifies first-year inclusions, renewals, external charges and the delivery/revisions/payment/support items that must be agreed in the written quote. |
| F43 | Addressed | Removed reverse-calculated original prices and crossed-out discount claims. |
| F44 | Addressed | Removed unsupported sale and limited-time messaging; prices are clearly marked as starting estimates. |
| F45 | Addressed | Service and package enquiry links carry their context through the enquiry query parameter. |
| F46 | Addressed | Design and marketing pages show an actual poster and advertisement edit from the existing creator portfolio, with attribution. |
| F47 | Addressed | Film page includes user-activated playback for finished animation and advertisement examples, with direct YouTube alternatives. It does not claim those examples use AI. |
| F48 | Addressed | Contact information stacks on narrow screens and stays readable at 320 px. |
| F49 | Addressed | Added a concise price summary, explicit inherited features without conflicting capacity limits, compact mobile disclosure and an action per tier. |
| F50 | Addressed | Primary body text, mobile inputs and navigation use a readable shared scale and responsive layouts. |
| F51 | Addressed | Removed ambient animation, autoplaying reels and decorative JavaScript loops from active pages. Final landing snapshots have zero running animations. |
| F52 | Addressed | Readable content stays visible; scroll-dependent fades, resets and repeated entrances were removed. |
| F53 | Addressed | Essential headings, copy and CTAs render immediately; global reduced-motion support remains. |
| F54 | Addressed | Removed global media prewarming; route experiences are lazy-loaded and below-fold images use lazy loading. |
| F55 | Addressed | Removed the blocking boot overlay completely; decorative image loading cannot gate access to the page. |
| F56 | Addressed | Removed the forced minimum startup and exit waits. |
| F57 | Addressed | Split landing, service, creative and education experiences. Main JavaScript is about 266 kB rather than the previous 1,296 kB. |
| F58 | Addressed | The app requests one Inter stylesheet and uses deliberate system/serif fallbacks instead of repeated Roboto loads and an unloaded Poppins dependency. |
| F59 | Implemented; deployment configuration required | API defaults to same-origin /api, never visitor localhost. Local Vite proxies work; production needs an /api reverse proxy or VITE_API_BASE_URL. |
| F60 | Addressed | Replaced public backend/database/admin-role instructions with learner-facing loading, access and empty-state copy. |
| F61 | Addressed via supported recovery channel | Login offers an explicit account recovery email path. Automated password-reset tokens were not introduced. |
| F62 | Addressed | Registration explains the actual 8–120 character password rule; identity/current/new password autocomplete and validation are explicit. |
| F63 | Addressed | Replaced Vite favicon with the NuraNova mark. |
| F64 | Implemented; public origin configuration required | Added route-aware runtime metadata and static per-route build metadata. Set VITE_SITE_URL for absolute canonical/share URLs and sitemap/robots output. |
| F65 | Addressed | Footer has an intentional current year, real contact information, working social links and policy destinations. |
| F66 | Addressed | Lint now passes with no errors or warnings. Player state resets use keyed sessions; load failure has a recovery state. Backend tests use isolated H2. |

## Additional corrections discovered during implementation

- Removed an unrelated Class Management destination from the public project list. The POS deployment requires sign-in, so it now offers a demonstration enquiry rather than presenting a public live preview.
- Replaced stale hardcoded photo paths after the supplied assets were reorganized into SHOOTS albums. The media preparation step now discovers album folders and regenerates the gallery manifest during builds; original files are preserved.
- Fixed UTF-8 punctuation in the updated UI, and replaced the old nested dialog behavior with Escape handling that closes only the top confirmation.
- Added a video load error and retry state and made the avatar file chooser keyboard-accessible.

## Scope and handoff

Changes are in the existing repository. Existing learning, profile, administration and protected media features are retained. External portfolio work was sourced from the portfolio already linked by the original application and is documented in [media sources](../../public/work/README.md). Live-site link ownership, creative claims and project prices should continue to be maintained as the business changes.
