# Bloom Capture photography page

Implemented the requested photography-page design using the existing homepage's rounded glass cards, soft shadows, blue/violet accents, and responsive layout. Homepage sources, shared service cards, navigation, global styling, and the AI page are unchanged.

The page uses the slogan **Where moments bloom into memories** and the supplied Bloom Capture logos and photographs.

## Content and interactions

- Six service categories: graduation, preshoots, weddings, events, birthdays, and videography.
- Graduation: Group Rs. 3,750 per person; Individual Rs. 8,750; Couple Rs. 14,750. Photo allowances and session durations follow the supplied package details. No unspecified duration or JPG entitlement is added to the group package.
- Graduation videography: optional Rs. 15,000 add-on for an up to 1-minute edited video, including shooting and editing.
- Confirmed guide budgets: preshoot Rs. 25,000; wedding Rs. 60,000; events Rs. 30,000; birthday Rs. 25,000; standalone videography Rs. 20,000. Final quotes depend on selected services.
- One WhatsApp enquiry combines the package, optional graduation video, group size, custom finishing/video/camera requests, preferred date, location, and notes. Graduation totals calculate from the supplied prices; custom requests do not invent additional prices.
- All 70 photographs remain available through collection/session filters, progressive loading, and a full-frame viewer with keyboard controls, focus containment, Escape, and focus restoration.
- Scroll entrances, gentle finite floating motion, card hover states, and image transitions respect reduced-motion preferences.

## Verification

- Production build passes.
- 40 content and interaction checks pass; WhatsApp opening was intercepted during testing, so no message was sent.
- 48 layout combinations pass: widths 320, 360, 390, 768, 1024, 1440, 1920, and 2560 pixels, across both themes and all three package categories.
- Six automated WCAG A/AA checks on the photography page report no violations. This is automated validation, not full assistive-technology certification.
- No browser runtime errors. All displayed gallery images decode, and all 140 gallery preview/full-size assets exist.

[Desktop](bloom-cards/hero-light-final.png) · [Mobile](bloom-cards/mobile-light-final.png) · [Dark theme](bloom-cards/hero-dark-final.png) · [Package cards](bloom-cards/packages-light-final.png) · [Gallery](bloom-cards/gallery-light-final.png) · [Detailed checks](bloom-cards/checks.json)

The implementation is local. No deployment was performed.
