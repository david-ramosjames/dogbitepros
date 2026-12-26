# Dog Bite Pros

A mobile-first Node site with server-rendered guides, a two-step review request and an optional follow-up upload. DM Sans is hosted locally under its included license. Illustrations are original generated artwork. Icons come from lucide-static.

The dedicated /get-help route shows only the request flow, a brief disclosure and an in-form privacy dialog. When reached from the homepage, the same form moves into this layout without storing answers. Going Back restores the main site. A fresh load starts a new request. With intake enabled, content pages link directly to /get-help.

## Run and verify

Use Node 24 and npm. Run `npm ci`, then `npm start`. The default port is 3000. Run `npm test` with Chromium installed at /usr/bin/chromium or specify CHROMIUM_PATH. The test uses a local mock with synthetic input, checks page links and structured data, and exercises both submission steps.

Preview mode is the default. Search indexing is disabled. The ZIP is checked with the local zipcodes package via a same-site request. The preview never sends a lead or saves a photo. There is no contact autosave, no third-party analytics and no CRM account attached.

## Connecting delivery

Keep credentials on the server. The current adapter in server.js expects both LEAD_WEBHOOK, an HTTPS URL, and LEAD_TOKEN, a private high-entropy secret used for bearer authorization and receipt signing. Configure only after selecting and testing a receiving service. Setting them switches intake on. On Vercel the Express app uses VERCEL_ENV=production to enable indexing on dogbitepros.com. For another host, set PUBLIC_SITE=true on the production domain only. A production site without delivery credentials provides guides and state laws with intake closed. Its sitemap omits /get-help. Reserve delivery credentials for production or a dedicated test endpoint. An optional GOOGLE_SITE_VERIFICATION variable accepts the content value from the Search Console HTML tag for the homepage.

The endpoint receives JSON with an Idempotency-Key header made from the request reference and event type. Persist the record and deduplicate by that key before returning a successful 2xx response. The server does not keep a second copy. The receiving service must route only to the partner allowed to contact the person, protect sensitive information, and record consent.

- The review event contains ref, received in UTC, victim, when, zip, city, state, phone, email, consent and consentVersion. The incident ZIP maps to a postal city and state. It may differ from the municipality or legal jurisdiction. Keep ZIP as a string. The values self, other and none distinguish the three incident answers. The time ranges map to today, week, month, half, year, older or unsure in intake.js.
- The optional details event uses the same ref with story and an array of base64 JPEG photos. The first event must succeed before a short-lived upload receipt is issued. A browser refresh ends the optional session. The receipt lasts one hour. The server checks image formats and size, resizes and strips metadata from the forwarded copies. Original photos should be kept by the injured person.
- Consent version review-v1 uses the checkbox in intake.js. Archive the exact notice and update the version whenever the wording changes. The form asks for the submitter’s own contact details. Do not add a person to an unrelated campaign.
- Store any webhook secret in a protected runtime setting. Review edge request limits, client address handling behind the chosen proxy, abuse filtering, monitoring, log redaction, secure storage and deletion policies. Avoid logging ZIP lookup paths, bodies, receipts or secrets. Verify failure and retry behavior against the actual destination before launch.

## Site files

- site.js renders the site, page metadata and navigation. intake.js contains the form.
- states.js and references.json contain state summaries and source links. guides.js contains the practical guides. statistics.js holds the national chart series and summary.
- public/assets holds the local art, styles, fonts and interaction code.
- claims.json stores state insurance claim counts and average costs by reporting year. state-claims.js stores national benchmarks, comparison logic and source URLs. The [2019 Triple-I map](https://public.tableau.com/views/DogBitesByState/Dashboard1) covers every state and D.C. Later reports, including the [2025 summary](https://www.iii.org/article/spotlight-on-dog-bite-liability), break out selected states. Missing counts are null. Claims include other dog-related injuries.

Before opening intake, review consent, privacy, medical and legal content and confirm the hosting provider's upload limits. Vercel Functions limit request bodies to 4.5 MB including multipart overhead.
