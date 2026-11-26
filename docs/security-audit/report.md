# Security audit — PraSanghi website

**Date:** 26 November 2026 · **Verdict: C — SECURITY INVESTIGATION BLOCKED** (no Critical or High findings remain open; the score cannot reach 95 without owner and infrastructure actions listed in section 8)

## 1. Scope, authorisation and environment

- **Authorised by:** the repository owner (project tech lead), who requested this audit.
- **Active testing target:** a local production build only (`next build` + `next start` on `http://localhost:3599`), using synthetic data. No Resend key was set locally, so no email was sent at any point.
- **Live site** (`https://prasanghilegal.vercel.app`): passive checks only (one `HEAD`/`GET` for headers and the HTTP→HTTPS redirect). No payloads were sent. The probe script refuses non-local targets.
- **Not tested:** Vercel project settings, DNS, the Resend account, GitHub repository settings. These need owner access (section 8).

## 2. Architecture examined

| Layer | Finding |
|---|---|
| Framework | Next.js 16 App Router, React 19. All 58 pages are statically prerendered. |
| Server code | Exactly two Server Actions in `src/app/actions/send-mail.ts`: `sendInquiry` (contact form) and `sendApplication` (careers, optional CV upload). There are no route handlers, no middleware/proxy, and no API routes. |
| Data stores | None. No database, no file storage. Form data goes straight to Resend as an email and is not stored. |
| Authentication / sessions | None. There are no accounts, logins, roles or protected pages. |
| Browser storage | localStorage: language and theme. sessionStorage: splash seen, disclaimer accepted. One cookie: the consent choice. None of these is sensitive. |
| Third parties | Resend (email, server-side), Vercel Analytics (only after consent), Cloudflare Turnstile (code present, disabled until keys are set), images from Unsplash through the Next image optimizer. |
| Hosting | Vercel. CI/CD is Vercel's Git integration; there are no workflow files in the repo. |

### Attack surface inventory

| Surface | Method | Auth | Input | Controls (after remediation) |
|---|---|---|---|---|
| 58 static pages, `robots.txt`, `sitemap.xml`, `opengraph-image` | GET | none | none | security headers, CSP |
| `sendInquiry` (POST to `/`, `/contact` with `Next-Action`) | POST | none (public by design) | name, phone, email, topic, message, honeypot | Next origin check (CSRF), zod validation, control-char stripping, HTML escaping, rate limit, honeypot, timeout + safe errors |
| `sendApplication` (POST to `/careers`) | POST | none (public by design) | as above + role, link, CV file | as above + Turnstile (when configured), size cap, magic-byte + extension check, filename sanitisation |
| `/_next/image` | GET | none | `url`, `w`, `q` | allow-list reduced to `images.unsplash.com` + local files |
| Newsletter form (footer) | none (client only) | — | email | not wired to any backend (section 7, PRIV-01) |

## 3. Tools actually used

`npm audit` (production and full tree), `npm view` (release dates, for supply-chain age checks), `curl`, a custom Node probe (`scripts/security-probe.mjs`, 47 checks, it encodes Server Action calls with React's own `encodeReply` wire format), Vitest regression suites, `tsc`, ESLint, `git log -p` secret pattern scan, and Chrome (real-browser CSP and function checks).

**Not used** (not installed, and source code was not uploaded to external scanners): OWASP ZAP, Burp, Nuclei, Semgrep, CodeQL, Gitleaks, Trivy, Snyk. The secret scan was a grep for known key formats, not Gitleaks.

## 4. Findings (case files)

| ID | Offence | Component | Severity | Status |
|---|---|---|---|---|
| SEC-001 | Known-vulnerable framework and dependencies | `package.json` | **Critical** | Released |
| SEC-002 | CVs over 1 MB fail with HTTP 500 (body limit) and the client does not handle it | `next.config.ts`, form components | Medium | Released |
| SEC-003 | Upload type trusted from the browser's MIME claim | `sendApplication` | Medium | Released |
| SEC-004 | No rate limiting on public form actions | `send-mail.ts` | Medium | Released (per instance); platform layer blocked |
| SEC-005 | CR/LF accepted in fields placed in the email subject | `send-mail.ts` | Low | Released |
| SEC-006 | No security headers (CSP, clickjacking, nosniff, referrer, permissions) | `next.config.ts` | Medium | Released |
| SEC-007 | Image optimizer allowed unused remote hosts | `next.config.ts` | Low | Released |
| SEC-008 | Unhandled network exceptions in delivery and Turnstile | `send-mail.ts` | Low | Released |
| SEC-009 | Resend error body (can echo personal data) written to logs | `send-mail.ts` | Low | Released |
| SEC-010 | `X-Powered-By: Next.js` disclosed | `next.config.ts` | Informational | Released |
| SEC-011 | Consent cookie set without `Secure` | `lib/cookies.ts` | Informational | Released |
| SEC-012 | Honeypot hits returned a validation error instead of a silent drop | `send-mail.ts` | Informational | Released |

### SEC-001 — Known-vulnerable framework and dependencies · Critical
- **Proof:** `npm audit --omit=dev` before: 18 (2 critical, 8 high). `next@16.3.5` falls in the ranges of GHSA-2464-fhr4-w9xw (RCE, Image Optimization API), GHSA-p3m5-59mp-jv5r (DoS, Server Actions), GHSA-vcvr-r3jv-pc5j (RCE, `next/og`) and GHSA-cjq9-62q9-8jv4 (SSRF, image optimizer). The site uses all three components: `/_next/image`, Server Actions, and `opengraph-image.tsx`. `zod@4.6.5` matched GHSA-mrhx-c7xc-m3w5 (High, memory exhaustion). The `shadcn` CLI sat in production dependencies and pulled in `@modelcontextprotocol/sdk`, express, hono and `proxy-addr` (critical).
- **Root cause:** dependencies not updated since September. A build-time CLI was declared as a runtime dependency.
- **Remediation:** `next` and `eslint-config-next` to 16.4.6, `zod` to 4.6.7, `vitest` to 5.0.5. `shadcn` moved to devDependencies (4.23.0; it is only used at build time, through `@import "shadcn/tailwind.css"`). Overrides pin `source-map-js@1.2.2` and `minimatch@11.0.8`. Every chosen version is at least 14 days old. Newer patch releases (vitest 5.1.2, minimatch 11.0.9, source-map-js 1.2.4) were deliberately rejected as too fresh.
- **Retest:** `npm audit --omit=dev` and `npm audit` both report **0 vulnerabilities**. Build passes 65/65, tests pass.
- **Mapping:** OWASP A03:2025 (also A06:2021, A9:2017) · ASVS v5 V15.2 · CWE-1395.

### SEC-002 — CVs over 1 MB fail with HTTP 500 · Medium
- **Proof:** a 2 MB synthetic PDF returned HTTP 500, and the server log showed `Error: Body exceeded 1 MB limit.` The form promises 4 MB. On the client, `await sendApplication()` threw, so no toast appeared and the button just stopped responding.
- **Root cause:** Next's default `serverActions.bodySizeLimit` is 1 MB. There was no try/catch around the action call.
- **Remediation:** `bodySizeLimit` is now `MAX_CV_MB + 0.25` MB (4.25 MB, under Vercel's 4.5 MB cap). Both forms now catch transport failures and show the phone/email fallback.
- **Retest:** the 2 MB PDF reaches delivery. 5 MB is still rejected at the framework. A browser end-to-end submit shows the friendly toast. `security-config.test.ts` guards the limit.
- **Mapping:** A10:2025 · CWE-755.

### SEC-003 — Upload type trusted from the browser · Medium
- **Proof:** a Windows PE binary (`MZ` header) sent as `cv.pdf` with type `application/pdf` was accepted. So was a real PDF named `cv.pdf.exe`. Either would have been attached to an email to the firm's staff.
- **Root cause:** the only check was `cv.type`, which the client controls.
- **Remediation:** `detectCvKind()` requires the file's magic bytes (`%PDF-`, OLE2, or ZIP/OOXML) and its extension to agree. `safeCvFilename()` strips paths and forces the detected extension.
- **Retest:** the probe rejects the PE, double-extension and SVG cases, and a legitimate PDF passes. Unit and action tests cover all of them.
- **Residual (Probation):** macros inside a genuine `.doc`/`.docx` cannot be detected without a malware scanner. Staff should open CVs in Gmail's viewer.
- **Mapping:** A06:2025 / A04:2021 · ASVS V5.2 (file upload) · WSTG-BUSL-08/09 · CWE-434.

### SEC-004 — No rate limiting · Medium
- **Proof:** 15 rapid inquiries from one client all reached delivery (15/15). Resend's free tier allows 100 emails a day, so one script could silence the firm's enquiry channel for a day and flood the inbox.
- **Remediation:** a fixed-window limiter allows 5 submissions per IP per 10 minutes per form, with a backstop of 40 per 10 minutes per instance. It applies before parsing, and a hit is logged without the IP address.
- **Retest:** 5/15 reached delivery and the rest got the "please wait" message. A unit test covers it.
- **Residual:** memory is per serverless instance, so a distributed attacker is not stopped. The durable layer is a Vercel Firewall rate-limit rule plus Turnstile (section 8). This is **blocked** on owner access.
- **Mapping:** A06:2025 · OWASP API4:2023 · ASVS V2.4 (anti-automation) · CWE-770.

### SEC-005 — CR/LF in subject fields · Low
- **Proof:** `topic = "Hi\r\nBcc: victim@example.com"` passed validation and went into `subject`. Resend uses a JSON API, so true header injection is unlikely, but a provider rejection would silently lose the inquiry.
- **Remediation:** single-line fields go through `singleLine()`, which strips C0/C1 controls and U+2028/9. The subject is stripped again in `deliver()`. The message body keeps its newlines.
- **Retest:** `send-mail.test.ts` asserts the subject sent to Resend contains no CR or LF.
- **Mapping:** A05:2025 · WSTG-INPV-10 · CWE-93.

### SEC-006 — No security headers · Medium
- **Proof:** locally, none of CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy` or `Permissions-Policy` were sent. Live, only Vercel's HSTS was present. Pages could be framed (clickjacking).
- **Remediation:** sitewide CSP (`default-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, explicit hosts for Turnstile and Vercel Analytics, `upgrade-insecure-requests`), plus XFO DENY, nosniff, strict-origin-when-cross-origin, a restrictive Permissions-Policy, COOP same-origin, and HSTS without `preload`.
- **Retest:** the probe sees all headers. In Chrome, framing the site returns an empty frame, and an injected cross-origin form post is blocked by `form-action`. Under the policy, the inline pre-paint script still runs (Hindi and classic theme applied), React handlers work, 0 images are broken, 6 fonts load, and the contact form completes end to end.
- **Residual (Probation):** `script-src 'unsafe-inline'`. A nonce would make all 58 static pages dynamic (Next CSP guide, "Without Nonces"). The site renders no visitor-supplied content, so there is no stored or reflected XSS sink to exploit it.
- **Mapping:** A02:2025 · ASVS V3.4 · Mozilla Web Security Guidelines · CWE-1021, CWE-693.

### SEC-007 — Unused image hosts · Low
- **Proof:** `/_next/image?url=https://picsum.photos/200` returned 200. `picsum.photos`, `fastly.picsum.photos`, `i.pravatar.cc` and `randomuser.me` were left over from mock-ups, and anyone could use the optimizer as a proxy for them, at the firm's expense.
- **Remediation:** the allow-list is now `images.unsplash.com` only. **Retest:** picsum now returns 400. Metadata IP (`169.254.169.254`) and foreign hosts also return 400.
- **Mapping:** A01:2025 (SSRF now sits under Broken Access Control) · CWE-918.

### SEC-008 / 009 / 010 / 011 / 012 — Low and informational
- **008:** `fetch` to Resend or Turnstile could throw (network error, no timeout). Now wrapped with 15 s and 10 s timeouts. Turnstile **fails closed** once a secret is set.
- **009:** `console.error` wrote Resend's response body, which can echo submitted names and emails. Now it logs the status only. A test asserts no email address reaches the log.
- **010:** `poweredByHeader: false`.
- **011:** the consent cookie gets `Secure` on HTTPS.
- **012:** the honeypot schema used `max(0)`, so bots got a validation error (a hint to retry). It now accepts the value and returns a silent `ok`, without sending.

## 5. OWASP coverage matrix

| OWASP 2025 | Historical equivalents | Applicable? | Result |
|---|---|---|---|
| A01 Broken Access Control (incl. SSRF) | A5:2004, A4/A7:2013, A5:2017, A01/A10:2021 | Partly: no protected resources exist. SSRF via the image optimizer applies. | Pass after SEC-007. Path traversal on dynamic routes returns 404. |
| A02 Security Misconfiguration | A10:2004, A6:2007, A6:2010, A5:2013, A6:2017, A05:2021 | Yes | Pass after SEC-006/010. No exposed `.env`, `.git`, `.vercel`, manifests or source maps (all 404). TRACE/PUT/DELETE rejected. |
| A03 Software Supply Chain Failures | A9:2013, A9:2017, A06/A08:2021 | Yes | Pass after SEC-001. Residual: no CI provenance or signing, `^` ranges (lockfile pins). |
| A04 Cryptographic Failures | A8:2004, A8/A9:2007, A7/A9:2010, A6:2013, A3:2017, A02:2021 | Limited: TLS and secrets only | Pass. HSTS and HTTP→HTTPS live. No secrets in git history (pattern scan). Keys are env-only. |
| A05 Injection | A1/A4/A6:2004, A1/A2:2007, A1/A2:2010, A1/A3:2013/2017, A03:2021 | Yes | Pass. Email HTML is escaped (test). JSON-LD escapes `<`. No SQL, shell or template sinks. CRLF fixed (SEC-005). |
| A06 Insecure Design | A04:2021 | Yes | Pass after SEC-003/004/012, with platform residuals. |
| A07 Authentication Failures | A3:2004, A7:2007, A3:2010/2013, A2:2017, A07:2021 | **Not applicable**: no authentication exists (code search found no auth, session or JWT library and no login route). | Excluded |
| A08 Software or Data Integrity Failures | A08:2021, A8:2017 (deserialization) | Partly | Pass. Server Action payloads are decoded by React's flight decoder (patched version). No webhooks. Turnstile verified server-side. |
| A09 Security Logging & Alerting Failures | A10:2017, A09:2021 | Yes | Partial: Vercel runtime logs only, no alerting (section 8). Logs carry no PII (SEC-009). |
| A10 Mishandling of Exceptional Conditions | A7:2004 (error handling), A6:2007 | Yes | Pass after SEC-002/008. Errors return digests only; no stack traces on 404 or 500. |

**CSRF** (A5:2007/A8:2013 era) was tested directly: a Server Action with `Origin: https://evil.example` is rejected by Next's origin check (HTTP 500 with only a digest, delivery not reached).

## 6. Test evidence

| Suite | Result |
|---|---|
| `scripts/security-probe.mjs` (47 live checks, local build) | Round 1: 34/46 pass (see SEC-001..012). Round 3: 46/47 (the one "fail" was an oracle limit, since CRLF is now stripped rather than rejected). Round 5: **47/47** |
| `src/lib/form-security.test.ts` | 11 tests: CRLF stripping, magic bytes, double extension, SVG, filenames, limiter, IP parsing |
| `src/app/actions/send-mail.test.ts` | 12 tests: delivery, CRLF, XSS escaping, honeypot, rate limit, network failure, PII-free logs, CV spoofing (3), Turnstile fail-closed. Network is mocked, nothing sent. |
| `src/lib/security-config.test.ts` | 5 tests: headers present, CSP directives, `poweredByHeader`, image allow-list, body limit vs Vercel cap |
| Full gate | `vitest` 39/39 · `tsc` clean · `next build` 65/65 static · `eslint` 0 warnings, 6 pre-existing `set-state-in-effect` errors (frontend audit P3) · `npm audit` 0 |
| Browser (Chrome) | framing blocked; CSP `form-action` enforced; inline script, hydration, images, fonts and the contact form work under the CSP |

The Chrome console tool does not record CSP violation reports, so a clean console was **not** taken as proof. The functional checks above are the evidence.

## 7. Privacy and compliance (technical findings; legal review required)

- **PRIV-01 (owner decision):** the footer newsletter form says "Thank you for subscribing" but stores nothing. It used to print the address to the browser console; that is removed. Telling someone they are subscribed when they aren't is a transparency problem under DPDP Act 2023 s.5 (notice) and s.6 (consent). Options: wire it to a list provider, or hide it until one exists.
- **PRIV-02 (legal review):** the privacy policy names Vercel and Analytics but not **Resend**, which processes every enquiry and CV, and it does not cite the DPDP Act 2023. Enquiries also land in a consumer Gmail inbox (`prasanghilegal@gmail.com`) for now. The firm's counsel should confirm the notice, retention and grievance-officer wording.
- **In place:** analytics load only after opt-in; the BCI disclaimer gates entry; no form data is stored by the site.
- This is not a legal determination of compliance with the DPDP Act, the IT Act 2000 or CERT-In directions.

## 8. Remaining risks and blocked actions

| ID | Action needed | Owner | Why it is blocked |
|---|---|---|---|
| BLK-1 | **Deploy** these fixes. Until then the live site still runs Next 16.3.5 with the advisories in SEC-001. | Owner: commit + push (deploys to Vercel) | Needs your go-ahead |
| BLK-2 | Add a Vercel Firewall rate-limit rule on POST requests carrying a `Next-Action` header (for example, 10 per minute per IP) | Vercel team admin | No access to team `prasanghilegal-5774` |
| BLK-3 | Create Cloudflare Turnstile keys and set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` + `TURNSTILE_SECRET_KEY`. Turnstile is currently fail-open by design; consider adding it to the contact form too. | Owner | Third-party account |
| BLK-4 | Retire the old `prasanghi-llp-web` Vercel project, or deploy the fix there too. Otherwise it keeps serving the vulnerable build. | Vercel admin | No access |
| BLK-5 | Alerting: Vercel log drain or notifications for 5xx spikes and `[send-mail]` errors | Vercel admin | No access |
| BLK-6 | Re-run the passive header check on the live URL after deploy | Me, after BLK-1 | Depends on BLK-1 |
| PRIV-01/02 | Newsletter decision; legal review of the privacy notice | Owner / counsel | Business and legal decision |

## 9. Score (evidence-based, out of 100)

Authentication (12) and Authorization (15) are **excluded as not applicable**: the site has no accounts, sessions or protected resources. The remaining 73 points are scored and normalised to 100.

| Domain | Weight | Score | Notes |
|---|---:|---:|---|
| API security | 12 | 10.5 | Distributed rate limiting and captcha are blocked (BLK-2/3) |
| Injection and input validation | 10 | 10 | |
| Data protection and cryptography | 10 | 9.5 | Enquiries go to a consumer Gmail inbox |
| Infrastructure and configuration | 10 | 8 | `unsafe-inline`; fixes not yet live; duplicate project (BLK-1/4) |
| Dependencies and supply chain | 8 | 7.5 | No CI provenance or signing |
| File handling | 5 | 4.5 | Macro documents undetectable |
| Business logic | 6 | 4.5 | Resend quota exhaustable by a distributed attacker |
| Logging and incident readiness | 5 | 3 | No alerting (BLK-5) |
| Privacy controls | 4 | 2.5 | PRIV-01/02 |
| **Total** | **73** | **60 → 82/100** | |

Round 1 estimate, on the same basis: about 52/100. Gates: no Critical or High open, no secrets exposed, no auth bypass possible, and every remediation retested.

## 10. Verdict

**C — SECURITY INVESTIGATION BLOCKED.** Every vulnerability found in code has been fixed and retested. The score stays below 95 because the remaining controls need access I don't have (Vercel team, Cloudflare, deploy approval) or an owner or legal decision. After BLK-1 to BLK-5 and the PRIV items, re-run sections 6 and 9.

### Reference mapping

| Vulnerability | Component | OWASP 2025 | ASVS / WSTG | CWE / advisory | Remediation | Retest evidence |
|---|---|---|---|---|---|---|
| SEC-001 | package.json | A03 | ASVS V15.2 | GHSA-2464-fhr4-w9xw, GHSA-p3m5-59mp-jv5r, GHSA-vcvr-r3jv-pc5j, GHSA-cjq9-62q9-8jv4, GHSA-mrhx-c7xc-m3w5; CWE-1395 | upgrades, overrides, shadcn to dev | `npm audit` 0 |
| SEC-002 | next.config, forms | A10 | — | CWE-755 | bodySizeLimit, client try/catch | probe 2 MB pass; browser toast |
| SEC-003 | sendApplication | A06 | ASVS V5.2; WSTG-BUSL-09 | CWE-434 | magic bytes + extension | probe + 4 tests |
| SEC-004 | send-mail | A06 | API4:2023; WSTG-BUSL-05 | CWE-770 | rate limiter | probe 5/15; test |
| SEC-005 | send-mail | A05 | WSTG-INPV-10 | CWE-93 | singleLine() | test |
| SEC-006 | next.config | A02 | ASVS V3.4; WSTG-CLNT-09 | CWE-1021 | headers + CSP | probe; Chrome framing and form-action |
| SEC-007 | next.config | A01 | WSTG-INPV-19 | CWE-918 | allow-list | probe 400 |
| SEC-008 | send-mail | A10 | — | CWE-755 | try/catch, timeouts | tests |
| SEC-009 | send-mail | A09 | ASVS V16.2 | CWE-532 | status-only logs | test |
