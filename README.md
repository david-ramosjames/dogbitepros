# Dog Bite Pros

A mobile-first Node site with server-rendered guides, a two-step review request and an optional follow-up upload. DM Sans is hosted locally under its included license. Illustrations are original generated artwork. Icons come from lucide-static.

The homepage includes a two-step form. The header, floating button and review links on content pages go to `/get-help`. This dedicated page shows only the form, a disclosure and a privacy dialog. Continue on the homepage moves the same form to that page. Going Back and reopening it from the homepage keeps the current step and answers in memory. No draft is written to browser storage. A fresh page load starts a new request.

## Run and verify

Use Node 24 and npm. Run `npm ci`, then `npm start`. The default port is 3000. Run `npm test` with Chromium installed at /usr/bin/chromium or specify CHROMIUM_PATH. The test uses a local mock with synthetic input, checks page links and structured data, and exercises both submission steps.

## How the form behaves

- **Local preview** is the default. Use test details only. The form checks ZIP codes on this server and simulates both submissions. Indexing is disabled.
- **Production with delivery paused** keeps the form and all review links visible. Visitors can view both steps without entering information. There are no ZIP lookups, lead submissions, uploads or simulated confirmations from this form. The API rejects review and upload requests. The site excludes `/get-help` from indexing and the sitemap until delivery is active.
- **Connected** requires both delivery settings below. The first step checks the incident ZIP on this server. The second requires the requester's full name, phone and affirmative consent. Email is optional. A confirmation appears only after the receiving service accepts the lead.

Vercel sets `VERCEL_ENV=production` on production deployments. Only dogbitepros.com is intended for indexing. For another host set `PUBLIC_SITE=true` on the production domain.

## Connecting delivery

Keep credentials on the server. Configure `LEAD_WEBHOOK` with a receiving service's HTTPS URL and `LEAD_TOKEN` with a private high-entropy secret used for bearer authorization and receipt signing. Use an isolated test endpoint and synthetic data to confirm delivery before setting both variables in the Vercel production environment and redeploying. To pause intake, remove the production delivery settings and redeploy.

For email delivery, the receiving service must handle the webhook and notify the designated attorney or intake team. An email address alone cannot be used as the webhook URL. Set recipients and ZIP routing rules on the receiving service. Keep injury details and photos out of email notifications, and provide the authorized recipient a secure way to access the record.

The endpoint receives JSON with an Idempotency-Key header made from the request reference and event type. Persist the record and deduplicate by that key before returning a successful 2xx response. The server does not keep a second copy. The receiving service must route only to the partner allowed to contact the person, protect sensitive information, and record consent.

- The review event contains ref, received in UTC, victim, when, zip, city, state, name, phone, email, consent and consentVersion. The incident ZIP maps to a postal city and state. It may differ from the municipality or legal jurisdiction. Keep ZIP as a string. The values self, other and none distinguish the three incident answers. The time ranges map to today, week, month, half, year, older or unsure in intake.js.
- The optional details event uses the same ref with story and an array of base64 JPEG photos. The first event must succeed before a short-lived upload receipt is issued. A browser refresh ends the optional session. The receipt lasts one hour. The server checks image formats and size, resizes and strips metadata from the forwarded copies. Original photos should be kept by the injured person.
- Consent version review-v1 uses the checkbox in intake.js. Archive the exact notice and update the version whenever the wording changes. The form asks for the submitter’s own contact details. Do not add a person to an unrelated campaign.
- Store any webhook secret in a protected runtime setting. Review edge request limits, client address handling behind the chosen proxy, abuse filtering, monitoring, log redaction, secure storage and deletion policies. Avoid logging ZIP lookup paths, bodies, receipts or secrets. Verify failure and retry behavior against the actual destination before launch.

## Site files

- site.js renders the site, page metadata and navigation. intake.js contains the form.
- states.js and references.json contain state summaries and source links. guides.js contains the practical guides. statistics.js holds the national chart series and summary.
- public/assets holds the local art, styles, fonts and interaction code.
- An optional `GOOGLE_SITE_VERIFICATION` variable accepts the content value from the Search Console HTML tag for the homepage.
- claims.json stores state insurance claim counts and average costs by reporting year. state-claims.js stores national benchmarks, comparison logic and source URLs. The [2019 Triple-I map](https://public.tableau.com/views/DogBitesByState/Dashboard1) covers every state and D.C. Later reports, including the [2025 summary](https://www.iii.org/article/spotlight-on-dog-bite-liability), break out selected states. Missing counts are null. Claims include other dog-related injuries.

Before opening intake, review consent, privacy, medical and legal content and confirm the hosting provider's upload limits. Vercel Functions limit request bodies to 4.5 MB including multipart overhead.

## Optional Google Analytics

Production uses a dedicated GA4 web stream. Set `GA_MEASUREMENT_ID` to override the public measurement ID or to `off` to disable the integration. Leave all enhanced measurement features off in the Google Analytics web stream. In particular, automatic history, form interaction and site search events would bypass the intended event selection. Do not enable advertising features or user-provided data collection.

The tag only loads after opt-in on the production origin. Global Privacy Control blocks collection. Visitors can change their choice in the footer or privacy policy. Page views use broad sections and approved referrer domains. The site only sends `generate_lead` after a confirmed live intake, never for a preview, a click, a failed request or a follow-up attachment. The event contains no request identifier or form data.

Run `node analytics.test.js` with `CHROMIUM_PATH` set to a Chromium executable. The test intercepts Google requests locally and uses synthetic details.
