# GA4 consent validation, December 24 2026

The dedicated Jarvis GA4 property exists, but production Google tracking remains inactive until deployment approval and final privacy review. The existing Vercel consent preference is separate and unchanged.

An intercepted, real Chromium test of the Dec 23 GA4 branch rebased onto the current production commit found that app.js can remove the original blog query string through history.replaceState before the later GA4 script initializes. GA4 may therefore have incorrectly treated that visit as eligible. The fix runs the consent script before app.js, snapshots the entry URL, checks both the entry and current URL, and disables tracking on eligible-state changes. No real Google requests or personal data were sent.

Verification: 40 standard Node tests, 272 generated pages, and real browser regression at 390px + 1440px. The browser test intercepted every request; it verified the Google script URL was requested only after separate opt-in and only once, sanitized explicit pageview commands, revocation/reload, exclusions for contact/estimator/privacy, URLs containing a query or fragment, sensitive referrers, alternate host, and privacy disclosure. The Google third-party script was deliberately replaced with a harmless fixture; these results verify application delivery and gating, not actual third-party script behavior or Analytics reporting.

Run: `bash scripts/build.sh && node --test tests/*.test.mjs`, then `CHROMIUM=/path/to/chromium python tests/google-analytics-browser.py` (requires Python Playwright). No network calls to Google, no live synthetic inquiries, no production changes. Preview hosts deliberately cannot collect GA4 data.
