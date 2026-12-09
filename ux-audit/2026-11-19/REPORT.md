# NuraNova Solutions — UI/UX audit

**Date:** 19 November 2026 · **Scope:** local repository, production frontend build · **Deliverable:** findings and recommendations; application code has not been redesigned or repaired.

## Assessment

The site has a recognizable logo, working responsive layouts in many areas, and some real portfolio material. It does not yet present a dependable path from discovering the business to making an enquiry. The most serious problems are the demo contact form, inconsistent contact details, inaccessible menu/dialog behavior, dead package and portfolio actions, unreadable dark-mode pages, and an unnecessarily blocking loader.

The impression of an AI-generated template comes from the combination of pastel auroras, floating stock-style illustrations, glossy pills, repetitive cards, generic promises, and animated text. This is a design judgment about the result, not a claim about how the site was made. Removing gradients alone will not solve it: the website needs more specific writing, genuine work, clear ownership, and complete user journeys.

**66 findings: 22 P1, 38 P2, and 6 P3.** Each includes evidence and an actionable correction. “Bug” means an observed behavior or a directly verified implementation defect; “Design” means a usability or visual recommendation; “Conditional” means deployment configuration affects whether the risk occurs; “Engineering” supports the UX review without claiming a visible bug.

### Priority definitions

| Priority | Meaning |
| --- | --- |
| P1 | Fix before treating the site as ready for enquiries: broken journeys, significant accessibility barriers, misleading interactions, or major readability/reliability problems. |
| P2 | Address in the next design/implementation pass: navigation, clarity, consistency, and significant friction. |
| P3 | Polish and maintenance improvements. |

### What was tested

- Built the application and served the resulting `dist` through Vite preview at `http://127.0.0.1:4173`.
- Inspected the landing page, all six service routes, and an unknown route in real headless Chrome.
- Tested widths of 320, 390, 768, and 1440 CSS pixels; tested the landing page in both themes and checked dark software and education pages separately.
- Ran axe-core on 15 route/viewport/theme scenarios, then manually checked navigation, contact submission, package switching, comment persistence, keyboard interactions, photo tabs, modal behavior, reduced motion, and a stalled image.
- Saved 51 screenshots and machine-readable browser evidence alongside this report. The additional disabled-WebGL probe preserved page content; no WebGL crash is asserted.

**Limits:** the local API at `localhost:8080` was unavailable. Successful registration, authenticated learning, lesson playback, profile changes, and admin operations were therefore not verified. Failed API requests here do not establish that the live deployment is broken. This is not an exhaustive browser/device certification or a security audit. No static review can guarantee that every possible bug has been found. No production performance score or real-user conversion rate was measured.

### Measured evidence

| Check | Result |
| --- | --- |
| Production build | Pass; Vite warns about a large JavaScript chunk. |
| ESLint | Fail: 6 errors and 1 warning. |
| Main JS output | 1,296.09 kB minified; 363.26 kB gzip estimate from the build. |
| Main CSS output | 201.72 kB; 37.72 kB gzip estimate. |
| Landing-page resource transfer | Approximately 9.35 MB during the inspected local production session, including the scroll-through. This is not a measured initial-load budget or live-site result. |
| Loader duration | Roughly 1.8–2.3 seconds in most local scenarios; one education-mobile run took 4.4 seconds. These are local observations, not Lighthouse metrics. |
| Stalled decorative image | Boot overlay still visible after 6.5 seconds; the hero already existed behind it. Source has no image preload timeout or overall deadline. |
| Landing-page height | 7,901 px at 1440×900; 11,648 px at 390×844; 12,069 px at 320×740. |
| Running CSS animations | 239 in the desktop landing snapshot after traversal; this count does not itself measure CPU use or frame rate. |
| Contact submission | Demo alert, zero POST/PUT/PATCH requests, fields cleared. |
| Package purchase/enquiry controls | Zero links or buttons inside the price cards. |
| Broken images | None detected in the 15 main scenarios. No whole-document horizontal overflow was detected at the tested widths. |

## Findings: broken journeys and navigation

| ID | Priority / type | Finding and evidence | Correction / acceptance condition |
| --- | --- | --- | --- |
| F01 | P1 · Bug | **The contact form does not send anything.** Submitting valid fields displays “Message sent (demo).”, makes no submission request, and clears the form. A prospective client loses their message. [Contact.jsx](../../src/pages/Contact.jsx#L166); `interactions.json → contact`. | Connect a real delivery endpoint. Show inline pending, success, and failure states; retain the message on failure and reset only after confirmed success. Verify receipt. |
| F02 | P1 · Bug | **Contact identities disagree.** Contact shows `nuranovasolutions@gmail.com` and `+94 78 294 0117`; the footer shows `hello@nuranova.com` and `+94 XXX XXX XXXX`; creative pages use WhatsApp `94763307535`. Ownership of the different real addresses/numbers was not verified. [Footer.jsx](../../src/components/Footer.jsx#L39), [Contact.jsx](../../src/pages/Contact.jsx#L394), [CreativeServiceDetail.jsx](../../src/pages/CreativeServiceDetail.jsx#L5). | Confirm the intended public channels and keep them in one shared configuration. Remove every placeholder; label genuinely separate channels by purpose. |
| F03 | P1 · Bug | **Footer navigation breaks on service routes.** Clicking About Us on the software page results in `/services/software-development-web-solutions#about`, where `#about` does not exist. Home and Services have the same problem. Header clicks have custom routing, so this confirmed defect applies to the footer and native header-link actions such as opening a link in a new tab. [Footer.jsx](../../src/components/Footer.jsx#L17); `interactions.json → detailFooterNavigation`. | Use `/#home`, `/#service-page`, `/#about`, and `/#contact`, preferably through router links. Test click, keyboard activation, and opening each link in a new tab from every route. |
| F04 | P1 · Bug | **Pricing ends without an action.** Visitors can compare prices but cannot select a package or enquire from a price card. Browser count: zero links/buttons inside `.web-price-card`. [About.jsx](../../src/pages/About.jsx#L383); [screenshot](home-desktop-packages.png). | Give every tier an “Enquire about Business Basic” style action that carries the website type, tier, and advertised price into the enquiry. |
| F05 | P2 · Bug | **The active navigation item is wrong.** The first home screen highlights Services. Scroll logic compares document scroll coordinates with `offsetTop` values relative to different containers: Home and Services both report `offsetTop: 0`, despite absolute tops of about 65 and 965 px. [Navbar.jsx](../../src/components/Navbar.jsx#L160); `interactions.json → initialNav/navScroll`. | Calculate all section positions in the same coordinate system or use a deliberate intersection-based scroll spy. Home must be active over the hero; other highlights must match the visible section. |
| F06 | P2 · Bug | **The landing page has two `id="contact"` elements.** The contact section and footer reuse the ID, making fragment targeting and section detection ambiguous. [Contact.jsx](../../src/pages/Contact.jsx#L354), [Footer.jsx](../../src/components/Footer.jsx#L5); `results.json → duplicateIds`. | Keep `contact` on the enquiry section and give the footer its own ID if needed. All document IDs must be unique. |
| F07 | P2 · Bug | **Comments present a public discussion that does not persist.** Adding a comment or reply only updates local component state; reloading removes it. The seeded named comment always returns with “4 hours ago”. [Contact.jsx](../../src/pages/Contact.jsx#L139); `interactions.json → commentsBefore/commentsAfterReload`. | Remove this from the business enquiry journey unless a maintained discussion is needed. If retained, implement persistence and truthful timestamps, and identify sample content during development. |
| F08 | P3 · Bug | **A user can repeatedly like the same comment.** Three clicks produced three likes; no toggle or per-user state exists. [Contact.jsx](../../src/pages/Contact.jsx#L216); `interactions.json → commentsBefore`. | Implement a reversible like state and appropriate persistence if the comment feature is retained. |
| F09 | P2 · Bug | **Footer social controls are inert.** YT, FB, IG, LI, and WA are spans, despite looking like interactive social icons. [Footer.jsx](../../src/components/Footer.jsx#L65); [screenshot](home-desktop-footer.png). | Link only real accounts, with accessible platform names and consistent icons; remove unavailable channels. |
| F10 | P2 · Bug | **Privacy Policy and Terms & Conditions are text rather than links.** Users cannot inspect the policies suggested by the footer. [Footer.jsx](../../src/components/Footer.jsx#L61). | Provide working, maintained destinations appropriate to the site, or remove the misleading navigation affordance until they exist. |
| F11 | P3 · Design | **The footer service list cannot navigate.** Six service names are plain list text even though each service has a route. [Footer.jsx](../../src/components/Footer.jsx#L25). | Make each service name a link to its corresponding detail page. |
| F12 | P2 · Design | **Contact details require manual copying.** The main email and phone are spans, and footer details are plain list text. This adds friction, especially on mobile. [Contact.jsx](../../src/pages/Contact.jsx#L394), [Footer.jsx](../../src/components/Footer.jsx#L39). | Use `mailto:` and `tel:` links with readable labels. Add a clearly labeled WhatsApp option if that is a supported channel. |
| F13 | P1 · Bug | **Restricted portfolio items have no usable fallback.** POS copy says a “full-site link” is available, but the portfolio section contains no external links. Fullscreen reopens the restriction message. [services.js](../../src/data/services.js#L32), [ServiceDetail.jsx](../../src/pages/ServiceDetail.jsx#L226); `interactions.json → portfolioExternalLinks`. | Provide “Visit live site” and an image/video preview independently of iframe support. A restricted embed must still have a useful next action. |
| F14 | P2 · Bug | **Unknown routes render a header and footer with no explanation.** `/does-not-exist` has no page body or recovery prompt; there is no wildcard route. [App.jsx](../../src/App.jsx#L31); [screenshot](unknown-route-top.png). | Add a useful 404 screen with Home and Services links. Decide how invalid service slugs should explain their failure instead of silently redirecting. |
| F15 | P1 · Bug | **API failure is presented as an empty course catalog.** With the backend unavailable, the page simultaneously shows “Failed to fetch” and “No courses published yet”. Those are different states, and there is no retry action. [EducationPlatform.jsx](../../src/pages/EducationPlatform.jsx#L660); [screenshot](education-empty.png). | Track error, loading, genuinely empty, and filtered-empty states independently. Show a plain explanation and Retry after a failed request; never infer “no courses” from a request failure. |

## Findings: accessibility and interaction behavior

| ID | Priority / type | Finding and evidence | Correction / acceptance condition |
| --- | --- | --- | --- |
| F16 | P1 · Bug | **The closed mobile menu remains in keyboard navigation.** At 390 px, the first Tab focuses the invisible Home link. CSS uses opacity and pointer events, which do not remove keyboard focusability. [Navbar.css](../../src/components/Navbar.css#L510); `interactions.json → mobileFirstTab`. | Use appropriate hidden/inert behavior while closed, with animation states managed separately. No closed-menu item may receive focus. |
| F17 | P1 · Bug | **Opening the mobile menu does not establish a usable focus flow.** Focus stays on the trigger; the next Tab goes to Explore More behind the overlay, then service buttons. Escape does close the menu. [Navbar.jsx](../../src/components/Navbar.jsx#L102); `interactions.json → menuTabSequence`; [screenshot](mobile-menu-open.png). | Move focus into the opened navigation and ensure the overlay behavior matches its accessibility model. Restore focus to the trigger on close; connect the trigger with `aria-controls`. |
| F18 | P1 · Bug | **The education auth dialog is not keyboard-modal.** Focus remains on the background Login trigger, Tab visits background controls, and Escape does not dismiss it. Eventually Tab exits the dialog into the footer. [EducationPlatform.jsx](../../src/pages/EducationPlatform.jsx#L236); `interactions.json → authFocusAfterOpen/authEscapeCloses/authTabSequence`. | Focus an appropriate dialog element on open, contain focus, make the background inert, support Escape, and return focus on close. Apply the same foundation to profile dialogs, which were source-reviewed but not authenticated-tested. |
| F19 | P1 · Bug | **Photo and portfolio lightboxes leave focus behind them.** After opening either viewer, focus remains on the original thumbnail/preview button and Tab moves to another background control. Both viewers do support Escape. [CreativeServiceDetail.jsx](../../src/pages/CreativeServiceDetail.jsx#L178), [ServiceDetail.jsx](../../src/pages/ServiceDetail.jsx#L439); `interactions.json → photoNextTab/portfolioNextTab`. | Reuse a tested dialog primitive that handles focus entry, containment, inert background, Escape, and restoration. |
| F20 | P2 · Bug | **The header brand is a mouse-only home control.** It is a div with `onClick`, not a link or button. [Navbar.jsx](../../src/components/Navbar.jsx#L395). | Make the whole brand a home link with a meaningful accessible name such as “NuraNova Solutions home”. |
| F21 | P2 · Design | **Contact and comment inputs depend on disappearing placeholders.** Contact Name, Email, Subject, and Message have no persistent visible labels; comment/reply inputs follow the same pattern. [Contact.jsx](../../src/pages/Contact.jsx#L437). Axe did not flag all of these as unlabeled because placeholders can supply accessible names; the visual usability problem remains. | Add associated visible labels, suitable autocomplete, field descriptions, and clear required-field guidance. Labels must remain visible after typing. |
| F22 | P1 · Bug | **The About description hides its actual text from assistive technology.** Its child span is `aria-hidden`, while a plain paragraph receives an invalid `aria-label`. Axe reports `aria-prohibited-attr`; the label is not a reliable substitute for the hidden content. [About.jsx](../../src/pages/About.jsx#L273). | Keep a complete accessible text node available from first render. If animation is retained, hide only the decorative duplicate. Verify with a screen reader. |
| F23 | P2 · Bug | **Navigation markup contains an invalid list child.** `.nav-pill` is a div directly inside a ul; axe flags the list on desktop. The link group also lacks a semantic nav wrapper. [Navbar.jsx](../../src/components/Navbar.jsx#L405). | Use a labeled nav landmark and valid list structure. Render the decorative pill outside the list, or as a pseudo-element. |
| F24 | P2 · Bug | **Most landing content sits outside the main landmark.** The outer page is a div, while only Contact is marked as main. Axe reports 20 content regions outside landmarks. [LandingPage.jsx](../../src/pages/LandingPage.jsx#L9), [Contact.jsx](../../src/pages/Contact.jsx#L354). | Put the complete landing content in one main element. Make Contact a section within it and add a visible-on-focus skip link. |
| F25 | P3 · Design | **Heading hierarchy does not describe the page consistently.** Contact introduces another h1 within the landing page; footer h4 headings skip levels and axe reports heading-order issues. [Contact.jsx](../../src/pages/Contact.jsx#L365), [Footer.jsx](../../src/components/Footer.jsx#L15). | Use a primary page heading and a coherent section hierarchy. Size headings through CSS instead of choosing levels for their default appearance. |
| F26 | P2 · Bug | **The website-type selector exposes no selected state.** Business versus Hotel is represented only by `.is-active`; browser inspection finds neither `aria-pressed` nor `aria-selected`. [About.jsx](../../src/pages/About.jsx#L369); `interactions.json → packageSelection`. | Implement either a clearly labeled pressed-button group or a complete tabs pattern. The selected category must be programmatically available. |
| F27 | P2 · Bug | **Photography tabs implement only part of the tab pattern.** They declare tab roles but do not implement arrow-key navigation/roving focus; ArrowRight leaves Baby Shoot selected and focused. The panel lacks a link back to a named active tab. [CreativeServiceDetail.jsx](../../src/pages/CreativeServiceDetail.jsx#L128); `interactions.json → photoAfterArrowRight`. | Implement the complete tabs keyboard and labeling pattern, or use simpler filter buttons with `aria-pressed`. |
| F28 | P1 · Bug | **Several text colors fail automated contrast checks.** Examples: pricing original prices 3.64:1, photography accent labels 2.81:1, photography tab numbers 3.15:1, and education blue outlined actions 3.67:1. White on the primary blue narrowly fails at 4.49:1. Details and exact selectors are in `results.json → axe`. | Adjust shared colors and verify text against its actual composite background. Aim for a margin above the required ratio, especially over changing translucent surfaces. Recheck both themes and interaction states. |

## Findings: visual identity, credibility, and page composition

| ID | Priority / type | Finding and evidence | Correction / acceptance condition |
| --- | --- | --- | --- |
| F29 | P1 · Bug | **Dark mode leaves major text unreadable on detail and education pages.** The software page retains dark hardcoded text on a darkened background; education headings/body copy also remain dark. [ServiceDetail.css](../../src/pages/ServiceDetail.css#L12), [EducationPlatform.css](../../src/pages/EducationPlatform.css); [software screenshot](software-dark.png), [education screenshot](education-dark.png). | Replace hardcoded text/surface colors with theme tokens and complete both theme states. Check every route, not just the landing page. |
| F30 | P2 · Design | **The dark-mode brand mark loses visibility.** The same dark logo asset is used against the dark header, unlike the adjacent light brand text. [Navbar.jsx](../../src/components/Navbar.jsx#L396); [screenshot](software-dark.png). | Supply a light/reversed logo variant and verify its contrast at the smallest rendered size. |
| F31 | P2 · Design | **Aurora gradients cover almost every content context.** The same purple/cyan/pink ambience sits behind the hero, cards, pricing, and contact form. It weakens section hierarchy and creates the strongest template-like impression. [App.css](../../src/App.css), [Background.jsx](../../src/components/Background.jsx); [hero](home-desktop-top.png), [contact](home-desktop-contact.png). | Use predominantly quiet, solid surfaces. Reserve one intentional brand treatment for a small number of moments; separate sections through composition, spacing, and content. |
| F32 | P2 · Design | **The same glossy card/pill vocabulary is overused.** Service cards, reasons, badges, pricing, form containers, and navigation compete through large radii, translucent borders, gradients, and shadows. [ServiceCard.css](../../src/components/ServiceCard.css), [About.css](../../src/pages/About.css), [Contact.css](../../src/pages/Contact.css). | Define a small set of surface roles. Use flatter content areas and reserve elevation for genuinely interactive overlays or selected elements. |
| F33 | P2 · Design | **The pages feel like several separate design systems.** Home/About use Roboto; general details inherit system fonts; photography switches to large editorial serif; the footer specifies an unloaded Poppins family. Photography can have its own art direction, but common controls, spacing, and typography do not establish a strong shared frame. [Home.css](../../src/pages/Home.css#L15), [CreativeServiceDetail.css](../../src/pages/CreativeServiceDetail.css#L508), [Footer.css](../../src/components/Footer.css#L7). | Define shared typography, container widths, button variants, spacing, and surface tokens. Allow service imagery to vary inside a consistent brand structure. |
| F34 | P2 · Design | **Generic floating illustrations substitute for business evidence.** Similar small 3D icon clusters recur around the hero and through secondary sections; several are blurred or cropped into decorative noise. [FloatingIcons.jsx](../../src/components/FloatingIcons.jsx); [mobile services](home-mobile-services.png). | Use fewer, purpose-specific illustrations and replace prominent decorative space with actual screenshots, film stills, photographs, or identifiable team material. |
| F35 | P1 · Design | **The homepage asks for trust before showing convincing work.** It leads with claims, service cards, and reasons; the useful web portfolio is on a service page and photography is another click away. [LandingPage.jsx](../../src/pages/LandingPage.jsx), [ServiceDetail.jsx](../../src/pages/ServiceDetail.jsx#L213). | Put a small selected-work section near the top, linking to concrete case studies. Include project role, scope, and verifiable outcomes where available. Do not invent client metrics or endorsements. |
| F36 | P2 · Design | **The hero does not quickly identify the offer or audience.** “Building Digital Experiences”, “It all starts with innovation”, and “Creative. Reliable. Innovative.” could describe many unrelated agencies. The practical explanation is small and late. [Home.jsx](../../src/pages/Home.jsx#L14); [screenshot](home-desktop-top.png). | State the services, intended client, and location/working model in plain language. Example direction: “Websites, software and visual content for Sri Lankan businesses.” Confirm positioning before finalizing copy. |
| F37 | P2 · Design | **Action labels are vague and repetitive.** Explore More plus six Contact/Learn More pairs provide weak clues about what follows. Contact gets the primary visual emphasis before users understand the service. [Home.jsx](../../src/pages/Home.jsx#L44), [ServiceCard.jsx](../../src/components/ServiceCard.jsx#L111). | Use a clear primary action such as “View our work” or “Discuss your project”; name service links descriptively, such as “Explore web development”. Let action hierarchy reflect the decision stage. |
| F38 | P2 · Design | **Long vertical sequences dilute momentum.** The mobile landing page is over 11,600 px tall and the mobile software page over 12,600 px. Large hero spacing, six service cards, reasons, three pricing tiers, another contact hero, and comments extend the route to enquiry. Length alone is not a defect; the repeated material adds limited decision value. `results.json → pageHeight`; [mobile hero](home-mobile-top.png). | Reduce repeated claims and ornamental space, expose the enquiry earlier, and give long pages useful section navigation. Preserve detail that helps choose a service. |
| F39 | P2 · Design | **The desktop hero heading is raster artwork.** The visible headline is an image, while an offscreen h1 and mobile text separately carry the words. The existing text fallback is a positive, but image text cannot respond naturally to text preferences and creates duplicate maintenance. [Home.jsx](../../src/pages/Home.jsx#L17), [Home.css](../../src/pages/Home.css#L85). | Render the heading as real text at every breakpoint and make the arrow a separate decorative element. Check text enlargement, wrapping, and dark mode. |

## Findings: content and commercial clarity

| ID | Priority / type | Finding and evidence | Correction / acceptance condition |
| --- | --- | --- | --- |
| F40 | P2 · Design | **About does not establish who is accountable.** “More Than Just Code” and a philosophy statement are followed by broad reasons; no identifiable people, roles, history, or working arrangement supports the trust claim. [About.jsx](../../src/pages/About.jsx#L7). | Introduce the actual people or responsible team, their roles, location, and how clients work with them. Add verified background rather than more adjectives. |
| F41 | P2 · Design | **Website packages are buried under About.** Buyers looking in Services must discover that pricing is further down an unrelated section. There is no dedicated pricing navigation or direct card-to-package connection. [About.jsx](../../src/pages/About.jsx#L356), [Navbar.jsx](../../src/components/Navbar.jsx#L6). | Place pricing with the relevant service or give it a clear section anchor and navigation label. Keep About focused on the company. |
| F42 | P1 · Design | **Package scope leaves purchasing questions unresolved.** Prominent text says domain, hosting and SSL are included; a feature line limits them to the first year. Renewal cost, delivery window, revisions, payment schedule, and third-party fees are not clearly stated alongside the offer. [About.jsx](../../src/pages/About.jsx#L58), [About.jsx](../../src/pages/About.jsx#L399). | State material inclusions, exclusions, first-year versus recurring charges, support scope, and delivery assumptions. Clearly identify anything requiring a custom quote. |
| F43 | P2 · Design | **The displayed original price is calculated backwards from the sale price.** `formatOriginalPrice` divides the current price by 0.85 and rounds it. The frontend does not store an independently defined regular price. [About.jsx](../../src/pages/About.jsx#L252). | Use approved regular and sale prices as explicit data, or drop the crossed-out price. Verify the commercial basis rather than assuming it from the arithmetic. |
| F44 | P2 · Design | **“15% OFF” and “Limited offer price” have no time or eligibility context.** The claim is repeated on every tier with no end date or applicable conditions in the UI. [About.jsx](../../src/pages/About.jsx#L386); [screenshot](home-desktop-packages.png). | State the actual offer conditions and date if applicable; otherwise present straightforward package pricing. |
| F45 | P2 · Design | **Service enquiry context is lost.** Every service card’s Contact button only scrolls to the same blank form; it does not identify the service the visitor chose. [Services.jsx](../../src/pages/Services.jsx#L35), [ServiceCard.jsx](../../src/components/ServiceCard.jsx#L113). | Carry the service into the enquiry subject/selection, leave it editable, and preserve it when switching views. |
| F46 | P1 · Design | **Design and marketing pages make capability claims without showing corresponding work.** They use generic illustrations and long reusable scope/process/deliverables sections; these services have no `portfolioProjects` entries. [services.js](../../src/data/services.js#L139), [services.js](../../src/data/services.js#L551), [ServiceDetail.jsx](../../src/pages/ServiceDetail.jsx#L213). | Add a small, genuine portfolio for each service with context and deliverables. If work is conceptual, label it honestly. |
| F47 | P1 · Design | **The AI production page does not demonstrate the sold output.** The prominent interactive character and creation stages animate/switch explanatory copy; visitors cannot judge a finished film or production quality from a showreel. [CreativeServiceDetail.jsx](../../src/pages/CreativeServiceDetail.jsx#L229); [screenshot](ai-desktop-top.png). | Show finished playable examples or clearly labeled concept work, with format, production role, and relevant constraints. Keep the character as secondary brand expression. |

## Findings: mobile and responsive usability

| ID | Priority / type | Finding and evidence | Correction / acceptance condition |
| --- | --- | --- | --- |
| F48 | P1 · Bug | **Contact information collapses into narrow text fragments at 320 px.** `.c-info-row` retains `28px 108px 1fr` plus gaps/padding. Email breaks every few letters, the number splits across four lines, and Colombo splits within the word. At 390 px it still wraps the email awkwardly. [Contact.css](../../src/pages/Contact.css#L285); [320 px screenshot](small-contact-info.png), [390 px screenshot](mobile-contact-info.png). | On small screens, stack the value below its label or use a compact icon plus one content column. Ensure email and telephone remain readable and tappable at 320 px and enlarged text. |
| F49 | P2 · Design | **Mobile pricing requires remembering earlier tiers.** Tall cards stack vertically; Medium/Premium feature lists depend on “Everything in” the previous tier. There is no concise comparison or selection action at the end of the reading sequence. [About.jsx](../../src/pages/About.jsx#L75); [screenshot](home-mobile-packages.png). | Show a compact comparison summary, make inherited inclusions inspectable without backtracking, and place an enquiry action on each tier. |
| F50 | P2 · Design | **Useful text is undersized relative to decorative headings.** Hero explanatory copy is 13 px; desktop navigation is around 12–13 px and falls to 11 px in a tablet rule. The giant heading, wide spaces, and tiny explanation weaken reading hierarchy. [Home.css](../../src/pages/Home.css#L181), [Navbar.css](../../src/components/Navbar.css#L292), [Navbar.css](../../src/components/Navbar.css#L447). | Use a consistent readable body scale, typically around 16–18 px for primary prose, and test navigation at tablet width and text enlargement. This is a recommendation, not a claim that WCAG prescribes that font size. |

## Findings: motion, loading, and performance

| ID | Priority / type | Finding and evidence | Correction / acceptance condition |
| --- | --- | --- | --- |
| F51 | P1 · Design | **Ambient motion continues across the entire landing experience.** The inspected desktop page had 239 running CSS animations after traversal, plus separate JavaScript animation loops. The photographic hero also scrolls automatically. There is no visible pause control. [FloatingIcons.jsx](../../src/components/FloatingIcons.jsx), [ServiceCard.jsx](../../src/components/ServiceCard.jsx#L60), [CreativeServiceDetail.jsx](../../src/pages/CreativeServiceDetail.jsx#L103). | Remove most ambient motion. Pause offscreen effects, honor motion preferences, and provide a way to stop nonessential moving content where required. Profile actual rendering cost before claiming a speed improvement. |
| F52 | P2 · Bug | **Service content repeatedly disappears and replays on scrolling.** Service cards fade/scale according to viewport position; the service hero resets when it leaves view; detail reveal classes toggle off on exit. This creates unstable scanning and allows focused content to become visually faded. [ServiceCard.jsx](../../src/components/ServiceCard.jsx#L25), [ServiceHero.jsx](../../src/components/ServiceHero.jsx#L37), [ServiceDetail.jsx](../../src/pages/ServiceDetail.jsx#L48). | Reveal readable content once, keep it visible, and do not animate essential information out of readability. Verify keyboard focus remains visible during scroll. |
| F53 | P2 · Bug | **Contact copy and its CTA are gated by typing timers even with reduced motion.** Contact’s typing effect does not check `prefers-reduced-motion`; the CTA is still empty early in the reduced-motion probe. Services also continue their JS subtitle typing even though CSS motion is reduced. [Contact.jsx](../../src/pages/Contact.jsx#L300), [ServiceHero.jsx](../../src/components/ServiceHero.jsx#L57); `interactions.json → reducedMotion`. | Render complete essential copy immediately, particularly for reduced motion. Any typing treatment should be decorative, brief, and independent of CTA availability. |
| F54 | P1 · Design | **The boot screen preloads unrelated media before allowing entry.** The global manifest includes image sets and both 3D models on every route, including pages that never display those models. This competes with useful content for bandwidth. [siteMedia.js](../../src/data/siteMedia.js), [AppBootOverlay.jsx](../../src/components/AppBootOverlay.jsx#L128). | Load only critical above-the-fold media first; lazy-load route-specific and below-the-fold assets. Remove full-site preloading as a prerequisite to reading. |
| F55 | P1 · Bug | **A single stalled image can block the site without an application deadline.** Image preloading resolves only on load/error, unlike video/model preload paths with timeouts. Holding the decorative `pusi` request left the full-screen loader visible after 6.5 seconds. [AppBootOverlay.jsx](../../src/components/AppBootOverlay.jsx#L27); `supplemental.json → slow-preloaded-image`; [screenshot](loader-stalled-image.png). | Make optional media unable to block content. Add a finite global deadline if any boot gate remains; provide usable content and fallback media when a request stalls. |
| F56 | P2 · Design | **Repeat visits have an artificial wait.** Boot always enforces 900 ms plus a 380 ms exit delay, regardless of whether meaningful content is ready. [AppBootOverlay.jsx](../../src/components/AppBootOverlay.jsx#L5). | Remove the minimum brand-animation delay. Prefer immediate rendering and localized loading feedback for actual work. |
| F57 | P2 · Engineering | **All service experiences share a large initial JavaScript bundle.** `App` imports ServiceDetail, which imports education, creative pages, and the 3D scene synchronously. The build produces a 1.296 MB main JS file and warns about chunk size. [App.jsx](../../src/App.jsx#L9), [ServiceDetail.jsx](../../src/pages/ServiceDetail.jsx#L4). | Split routes and heavy experiences with dynamic imports. Keep loading/error boundaries localized; compare production load behavior after the change. |
| F58 | P3 · Engineering | **Font loading is duplicated and font usage is inconsistent.** `index.html` requests Roboto twice, Home.css imports it again, and Footer.css requests Poppins by name without an observed loader for it. Browser caching may reduce transfers; the declarations are still redundant. [index.html](../../index.html#L15), [Home.css](../../src/pages/Home.css#L1), [Footer.css](../../src/components/Footer.css#L7). | Choose a small font set, request each needed family/weight once, and use shared font tokens with deliberate fallbacks. |

## Findings: education, metadata, and maintenance

| ID | Priority / type | Finding and evidence | Correction / acceptance condition |
| --- | --- | --- | --- |
| F59 | P1 · Conditional | **The API defaults to the visitor’s localhost if deployment configuration is absent.** `VITE_API_BASE_URL` falls back to `http://localhost:8080`; the local production build attempted that address. On a public deployment without the variable, this would target the visitor’s machine. [educationApi.js](../../src/lib/educationApi.js#L1). This does not prove a configured live deployment fails. | Require a valid production API origin or use an intentional same-origin API path. Verify the built deployment’s requests and cross-origin session behavior. |
| F60 | P2 · Design | **Internal implementation language leaks into the learning experience.** Public copy describes data being loaded “from the backend”, tells visitors to log in as the “nuranova admin account” to create courses, and discusses upgrading an account role. [EducationPlatform.jsx](../../src/pages/EducationPlatform.jsx#L2170). | Describe what learners can do and what happens next. Use learner-facing unavailable/empty states; keep admin and implementation instructions inside admin workflows. |
| F61 | P2 · Design | **Login provides no password recovery path.** The dialog has login/register and password visibility but no “Forgot password?” or account recovery guidance. [EducationPlatform.jsx](../../src/pages/EducationPlatform.jsx#L275); [screenshot](education-login.png). | Add a working recovery flow, or a supported recovery contact with clear expectations until self-service is available. |
| F62 | P2 · Design | **Registration does not explain password requirements or help password managers explicitly.** The form shows “Create a password” with no visible rule guidance and no appropriate `autocomplete` declarations for identity/current/new passwords. Backend acceptance rules were not tested. [EducationPlatform.jsx](../../src/pages/EducationPlatform.jsx#L325). | Align visible guidance and validation with actual server rules, add suitable autocomplete values, and show actionable errors without discarding input. |
| F63 | P3 · Bug | **The browser tab still uses the Vite favicon.** The entry HTML points at `/vite.svg`. [index.html](../../index.html#L7). | Replace it with the real brand favicon and verify common tab/bookmark sizes. |
| F64 | P2 · Design | **Most pages retain the generic title and lack useful share metadata.** Home, software, design, marketing, photography, and education report `nuranovasolutions`. The AI page sets a specific title, but `index.html` has no base description or social-preview metadata; its description update only works if that element already exists. [index.html](../../index.html#L22), [CreativeServiceDetail.jsx](../../src/pages/CreativeServiceDetail.jsx#L238); `results.json → title`. | Define route-specific titles and descriptions plus appropriate sharing previews. Verify direct-link previews with the deployment’s rendering approach, not only after client navigation. |
| F65 | P3 · Design | **The footer looks unmaintained.** It says © 2024 while the photography page says 2026, alongside a placeholder phone and inactive social/ policy text. A historical copyright year is not inherently wrong, but this combination weakens confidence. [Footer.jsx](../../src/components/Footer.jsx#L58), [CreativeServiceDetail.jsx](../../src/pages/CreativeServiceDetail.jsx#L119). | Set an intentional copyright date/range and review every footer field as real production content. |
| F66 | P2 · Engineering | **The current frontend fails its own lint check.** Six errors span Navbar, both players, Contact, and an unused EducationPlatform helper; Contact also has a ref-cleanup warning. These are engineering findings, not six independently proven user-visible failures. | Resolve the lint errors, inspect effect/state timing and timer cleanup, then require a passing production build and lint check before release. |

## Recommended design direction

### Make it feel authored by a real studio

1. **Lead with a specific proposition and real work.** Put two or three strong projects below the hero. Show what was made, for whom when disclosure is permitted, and the team’s contribution. Use outcomes only when verified.
2. **Create a restrained brand system.** Use a neutral page surface, a dark text color, one primary accent, one main sans-serif family, and a small spacing/radius scale. Let photography and film supply the visual richness. A serif accent can work for photography when navigation and controls remain consistent.
3. **Replace generic claims with helpful details.** Describe the actual work, deliverables, process commitments, support, and client responsibilities. Remove repeated uses of “premium”, “polished”, “purposeful”, and “innovative” when the sentence adds no specific information.
4. **Use motion to explain state.** Keep short feedback for hover, selection, and opening a panel. Remove repeated entrances, floating background clusters, and typing delays for essential copy.
5. **Finish every action.** A price leads to a contextual enquiry; a project opens a real destination; contact sends a real message; a policy opens a document; a dialog works with a keyboard.

### Suggested landing-page order

| Position | Content and purpose |
| --- | --- |
| 1 | Header: recognizable brand, Services, Work, About, Contact, and one clear enquiry action. |
| 2 | Hero: who the team helps, what it delivers, one primary CTA and one work CTA. |
| 3 | Selected work: concrete web, visual, or film examples with direct project links. |
| 4 | Services: short, distinct summaries linked to relevant detail and examples. |
| 5 | Process and people: a concise explanation of how a client works with the team. |
| 6 | Website packages: transparent scope, practical comparison, and contextual enquiry actions. |
| 7 | Contact: real channels, short labeled form, reply expectations that the team can actually meet. |
| 8 | Footer: useful navigation, accurate business details, working policies and social links. |

The comment feed adds little value to this business journey. Remove it unless maintaining a community is an explicit objective.

## Repair plan and release checks

### First: restore trustworthy journeys

- Fix F01–F04, F13, F15, F29, F48, F55, and the deployment configuration in F59 where applicable.
- Consolidate the public contact identity before connecting the enquiry flow.
- Verify a real enquiry reaches the intended recipient and that every advertised package has a clear next step.

### Next: complete accessibility and interaction foundations

- Fix closed/open menu focus, modal behavior, brand navigation, About text semantics, landmarks, selector state, and contrast: F16–F28.
- Correct scroll-spy calculations, unique IDs, and cross-route links.
- Test the full journey with keyboard only, a screen reader, reduced motion, and enlarged text. Check dialogs on a short mobile viewport as well as desktop.

### Then: simplify and strengthen the visual design

- Implement the shared design system and more specific content from F31–F47.
- Bring genuine work forward; reduce card repetition, oversized decorative spaces, and ambient motion.
- Add route loading boundaries and an intentional media strategy before judging performance improvements.

### Acceptance checklist

- Every primary enquiry CTA reaches a usable form/channel with the selected service/package retained.
- Contact success appears only after confirmed delivery; failure keeps the user’s text and offers recovery.
- Every footer link works from all service pages; unknown routes have clear recovery.
- Menu/dialog focus is visible and predictable; hidden content cannot receive focus.
- All published routes are readable in light and dark themes, at 320 px width and with enlarged text.
- Price inclusions, recurring charges, support, and any discount conditions are clear.
- Optional/slow media cannot prevent reading or navigation; no forced minimum boot delay remains.
- Build and lint pass; automated accessibility checks are supplemented by manual keyboard and screen-reader testing.
- Authenticated learning/admin journeys are separately verified against a running, correctly configured backend.

## Evidence and reproduction

### Key screenshots

| Evidence | Shows |
| --- | --- |
| [Desktop hero](home-desktop-top.png) | Generic messaging, ornamental background, Services highlighted on Home. |
| [Services](home-desktop-services.png) | Repeated glass cards, duplicated CTAs, small stock-style visual clusters. |
| [Desktop pricing](home-desktop-packages.png) / [mobile pricing](home-mobile-packages.png) | Offer presentation, vertically heavy comparison, no selection action. |
| [Contact at 320 px](small-contact-info.png) | Severe fragmentation of email, phone and location. |
| [Software dark mode](software-dark.png) / [education dark mode](education-dark.png) | Hardcoded dark text against dark surfaces. |
| [Login dialog](education-login.png) | Dialog layout; keyboard failure is captured in the interaction log. |
| [Stalled boot overlay](loader-stalled-image.png) | Whole-site gate held by a decorative image request. |
| [Unknown route](unknown-route-top.png) | Missing page body and missing 404 recovery. |

### Machine-readable records

- [results.json](results.json): 15 main scenario results, DOM measurements, accessibility selectors/ratios, resource timing, failed requests, and visible page text.
- [interactions.json](interactions.json): contact requests/alert, package actions, scroll-spy coordinates, keyboard focus sequences, comment persistence, tabs, and reduced-motion probe.
- [supplemental.json](supplemental.json): dark-page checks, mobile contact dimensions, and stalled-image result.
- [findings.csv](findings.csv): one row per finding for assigning and tracking work.
- [checks.txt](checks.txt): build/lint output and audit execution notes.

Scripts: [audit.mjs](audit.mjs), [interactions.mjs](interactions.mjs), and [supplemental.mjs](supplemental.mjs). The browser scripts use temporary `playwright` and `axe-core` dependencies installed outside the project at `%TEMP%/nuranova-ux-audit-tools`; Chrome is explicitly selected. To reproduce, build the frontend, serve it on port 4173, install those audit dependencies into that temporary prefix, and execute each script with Node. Scripts write fresh evidence files. API-dependent success paths still require the backend.

### Standards used for recommendations

- Text contrast recommendations use [W3C WCAG 2.2](https://www.w3.org/TR/WCAG22/); the exact measured ratios are local axe-core results, not values obtained from that document.
- Dialog focus entry, containment, Escape behavior, and focus restoration follow the [W3C modal dialog pattern](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/dialog/).
- Long-running moving content should be evaluated against [W3C Pause, Stop, Hide](https://www.w3.org/WAI/WCAG21/Understanding/pause-stop-hide.html). Not every decorative animation is automatically a violation; applicability needs contextual review.
- For target sizing, [W3C Target Size (Minimum)](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum) distinguishes the 24 CSS pixel minimum criterion and its exceptions from the larger enhanced target recommendation. Small footer links were observed, but are not automatically counted here as a WCAG failure without checking spacing exceptions.
