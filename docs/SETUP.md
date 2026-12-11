# Infire setup

The public site is https://infireinc.com. Content changes are commits to `alexis88cu/infire-site` on `main`. Vercel redeploys from that branch. Subscriber emails are encrypted before they are committed, because this repository is public.

The site does not generate blog posts. Remove `ANTHROPIC_API_KEY`, `CRON_SECRET`, `NEWSLETTER_SECRET`, and `RESEND_AUDIENCE_ID` from Vercel if they are still set. Nothing reads them.

## Environment variables

Set these in the Vercel project `infire-site` (Settings → Environment Variables), then redeploy.

### Admin login

| Name | Where to get it |
| --- | --- |
| `ADMIN_PASSWORD` | Choose a long password (12+ characters). This is the password itself, not a hash. The server hashes it before comparing. |
| `SESSION_SECRET` | Run `openssl rand -base64 32` and paste the result. At least 16 characters. It signs the admin cookie, signs the member sign-in cookie (30 days, httpOnly), and encrypts the subscriber list. Do not change it after subscribers exist, or the list cannot be read and existing member sessions stop working. Export the CSV from the admin first if you must rotate it. No separate member secret is required. |

### Assistant

| Name | Where to get it |
| --- | --- |
| `ASSISTANT_API_TOKEN` | Run `openssl rand -base64 32`. A different value from `SESSION_SECRET`. Send it as `Authorization: Bearer …` on `/api/assistant/*`. |

### GitHub persistence

| Name | Where to get it |
| --- | --- |
| `GITHUB_TOKEN` | GitHub → Settings → Developer settings → Fine-grained personal access token. Repository access: only `alexis88cu/infire-site`. Permissions: Contents **Read and write**, Metadata **Read**. |
| `GITHUB_REPO` | Optional. Defaults to `alexis88cu/infire-site`. |
| `GITHUB_BRANCH` | Optional. Defaults to `main`. |

### Email (Resend)

| Name | Where to get it |
| --- | --- |
| `RESEND_API_KEY` | https://resend.com/api-keys → Create API key. |
| `FROM_EMAIL` | An address on a domain you verify in Resend, for example `newsletter@infireinc.com`. This stays the sender. Resend cannot send from a gmail.com address. |
| `REPLY_TO_EMAIL` | Optional. Reply-To on the newsletter, the welcome email, the member sign-in link, and admin copies. Validated the same way as `FROM_EMAIL`. When it is unset or not a valid email, Reply-To is `infire.inc.news@gmail.com`. |
| `ADMIN_EMAIL` | Optional. Where a copy of new paid signups is sent, for example `info@infireinc.com`. |
| `NEXT_PUBLIC_SITE_URL` | Optional. Defaults to `https://infireinc.com`. Sign-in links for this domain are rewritten to `https://www.infireinc.com`. |
| `MEMBER_ALLOWLIST` | Optional. Comma-separated emails, compared case-insensitively. These people can open Training and receive the weekly email without a PayPal subscription, unless their status is `unsubscribed`. If they are not in the subscriber list yet, the first sign-in creates an active record with no PayPal id. Do not put the addresses in the repository. |

Verify `infireinc.com` in Resend, then add the DNS records Resend shows (SPF and DKIM) in Cloudflare for `infireinc.com`. Wait until Resend says the domain is verified. Until `RESEND_API_KEY` and `FROM_EMAIL` are both set, the admin newsletter button returns an error and does not pretend the email went out. `REPLY_TO_EMAIL` is not required. The contact page, the site footer, and the newsletter footer show `infire.inc.news@gmail.com` as the customer service address. The admin Status tab lists the variable name and never its value.

### NICET Prep

| Name | Where to get it |
| --- | --- |
| `NEXT_PUBLIC_SHOW_NICET_PREP` | Set to `true` to show the NICET Prep tab in the nav and the page at `/nicet-prep` (TechLevelPrep). Any other value, or leaving it unset, hides the tab and `/nicet-prep` returns 404. The member benefit "5% off all TechLevelPrep courses" stays on the subscribe page, the training paywall, and the account page either way. This project has no sitemap, so the flag does not add a URL to one. |
| `INFIRE_MEMBER_CHECK_SECRET` | Run `openssl rand -base64 32`. Server only. Never prefix it with `NEXT_PUBLIC_`. TechLevelPrep sends it as `Authorization: Bearer …` on `POST /api/members/check` with JSON `{ "email": "…" }`. A matching active paid subscriber, or an address on `MEMBER_ALLOWLIST` that is not unsubscribed, gets `{ "active": true }`. Everyone else gets `{ "active": false }`. The response includes no other member data. If this variable is unset, the header is missing, or the bearer is wrong, the route returns 401. If the subscriber list cannot be read, it returns 503 and does not guess. The admin Status tab lists the name and never the value. |

### PayPal

The paid newsletter costs **$9.99 per year** (one payment a year, 52 weekly issues). The displayed price is configurable. The amount PayPal charges is the price of the plan, so the plan must be billed once a year at the same amount.

| Name | Where to get it |
| --- | --- |
| `NEXT_PUBLIC_PAYPAL_CLIENT_ID` | PayPal Developer → Apps & Credentials → Live app → Client ID. The browser uses this. |
| `PAYPAL_CLIENT_ID` | Same Client ID. The server uses it. If you set only the public one, the server falls back to it. |
| `PAYPAL_CLIENT_SECRET` | Same app → Secret. Server only. Never prefix it with `NEXT_PUBLIC_`. |
| `NEXT_PUBLIC_PAYPAL_PLAN_ID` | PayPal → create a Product, then a Plan billed once a year at $9.99 (interval unit `YEAR`, count 1). Copy the Plan ID (`P-…`). No plan ID is hardcoded in the code. |
| `PAYPAL_PLAN_ID` | Same Plan ID. The server rejects subscriptions for a different plan. |
| `PAYPAL_WEBHOOK_ID` | PayPal → Webhooks → add `https://infireinc.com/api/paypal/webhook`. Events: `BILLING.SUBSCRIPTION.ACTIVATED`, `BILLING.SUBSCRIPTION.CANCELLED`, `BILLING.SUBSCRIPTION.EXPIRED`, `BILLING.SUBSCRIPTION.SUSPENDED`. Copy the Webhook ID. |
| `PAYPAL_ENV` | `live` or `sandbox`. Defaults to `live`. Sandbox credentials only work with `sandbox`. |
| `NEXT_PUBLIC_NEWSLETTER_PRICE` | Optional. Yearly price in dollars shown on the subscribe page. Defaults to `9.99`. Match it to the PayPal plan. The "less than $1 a month · about 19¢ per weekly issue" tagline is computed from this number. |

A person is marked as a paid subscriber only after the server asks PayPal for that subscription and PayPal says `ACTIVE`, and the plan id matches. Cancellation, expiry, and suspension arrive through the webhook. The newsletter send checks PayPal again before emailing anyone who has a subscription id.

The public subscribe page offers only the yearly plan. Older free records stay in the admin and are not emailed. Training and the weekly email require status `active` and a PayPal subscription id, unless the email is in `MEMBER_ALLOWLIST` and the status is not `unsubscribed`. Cancelling from `/account` calls PayPal and sets that status to `cancelled` immediately.

### Member sign-in

There is no member password. `/account/login` emails a one-time link with Resend, from `FROM_EMAIL`, only when the address matches a subscriber or `MEMBER_ALLOWLIST`. The page always answers "If that email is subscribed, we sent a sign-in link." The link lasts 20 minutes, works once, and sets the `infire_member` cookie for 30 days. The cookie is httpOnly and, in production, secure. It is signed with `SESSION_SECRET`. The link uses the host the person signed in from when that host is `www.infireinc.com` or an `infire-site` Vercel preview. A request on `infireinc.com` is sent to `https://www.infireinc.com` before the cookie is set, and the cookie domain is `.infireinc.com`, so the session survives the apex-to-www redirect. Any other host falls back to `https://www.infireinc.com`. After the link is used, the browser opens `/training`, or the same-site path passed as `next`.

An admin who is signed in at `/admin` can open `/training` on that same host, including a preview, without a paid subscription. Everyone else still needs an active paid membership.

`/account` shows the member's email, name, plan, status, start date, and the next PayPal billing date when PayPal returns one. An active member can cancel there. Sign-in attempts are rate-limited in each server instance (8 per IP and 4 per email every 15 minutes). The token stored in the subscriber file is a hash, not the link itself.

## Assistant API

Base URL: `https://infireinc.com`

Header on every call:

```http
Authorization: Bearer $ASSISTANT_API_TOKEN
Content-Type: application/json
```

### List draft projects that need research

```bash
curl -sS https://infireinc.com/api/assistant/projects \
  -H "Authorization: Bearer $ASSISTANT_API_TOKEN"
```

```json
{
  "projects": [
    {
      "slug": "okan-tower",
      "projectName": "Okan Tower",
      "address": "900 Biscayne Blvd",
      "city": "Miami",
      "state": "FL",
      "zipCode": "",
      "projectType": "",
      "sector": "",
      "year": null,
      "publishStatus": "draft",
      "needsResearch": true,
      "featuredImage": "",
      "updatedAt": "2026-12-07T15:00:00.000Z"
    }
  ]
}
```

Other lists:

- `?status=draft` all drafts
- `?status=published` published projects
- `?status=all` everything
- `?status=draft&needsResearch=false` drafts already researched

### Read one project

```bash
curl -sS https://infireinc.com/api/assistant/projects/okan-tower \
  -H "Authorization: Bearer $ASSISTANT_API_TOKEN"
```

### Submit research for one project

`POST` and `PATCH` do the same thing. The project stays a draft. `needsResearch` becomes false unless you send `"needsResearch": true`.

```bash
curl -sS -X POST https://infireinc.com/api/assistant/projects/okan-tower \
  -H "Authorization: Bearer $ASSISTANT_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "description": "Short card text.",
    "narrative": "Longer project narrative.",
    "buildingType": "High-rise residential",
    "sector": "Multi-Family Residential",
    "scope": "NFPA 13 wet-pipe system",
    "year": 2024,
    "location": { "city": "Miami", "state": "FL", "zipCode": "33132" },
    "images": [
      { "url": "https://example.com/tower.jpg" }
    ],
    "sources": [
      { "title": "Project page", "url": "https://example.com/okan" }
    ]
  }'
```

`buildingType` is stored as `projectType`. `scope` is stored as `systemsScope`. Images may instead be `{ "dataBase64": "<base64>", "filename": "tower.jpg" }` under `images` or `imageFiles`. The server downloads URLs, checks they are real images, and commits them under `public/images/projects/`. Max 8 images, 4 MB each. Use https URLs when you can; base64 makes the request large.

```json
{
  "ok": true,
  "project": { "slug": "okan-tower", "needsResearch": false, "publishStatus": "draft" },
  "imagesStored": ["/images/projects/okan-tower-1730000000000-0.jpg"],
  "imageErrors": []
}
```

Text is saved even if one image fails. `imageErrors` lists those failures.

### Create a blog post

```bash
curl -sS -X POST https://infireinc.com/api/assistant/posts \
  -H "Authorization: Bearer $ASSISTANT_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "title": "Riser room coordination",
    "slug": "riser-room-coordination",
    "summary": "What to settle before the architect locks the core.",
    "body": "**Coordination**\n\nPut the riser room on an exterior wall.\n\nSee the sources below.",
    "coverImage": "https://example.com/cover.jpg",
    "tags": ["NFPA 13", "riser room"],
    "sources": [
      { "title": "NFPA 13", "url": "https://www.nfpa.org/codes-and-standards/nfpa-13-standard-development/13" }
    ],
    "category": "Engineering Insight",
    "status": "draft",
    "sendNewsletter": false
  }'
```

`status` is `draft` or `published`. Publishing requires at least one source with a title and an http(s) URL. `sendNewsletter: true` is allowed only with `status: "published"`. The post is saved either way. If email then fails, the response is still HTTP 201 and `newsletter.ok` is false:

```json
{
  "post": { "slug": "riser-room-coordination", "publishStatus": "draft", "sources": [] },
  "newsletter": null
}
```

`coverImage` may be a URL string or `{ "url": "https://..." }` or `{ "dataBase64": "..." }`.

### Update a post

```bash
curl -sS -X PATCH https://infireinc.com/api/assistant/posts/riser-room-coordination \
  -H "Authorization: Bearer $ASSISTANT_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{ "status": "published", "sources": [{ "title": "NFPA 13", "url": "https://www.nfpa.org/codes-and-standards/nfpa-13-standard-development/13" }] }'
```

### List posts

```bash
curl -sS https://infireinc.com/api/assistant/posts \
  -H "Authorization: Bearer $ASSISTANT_API_TOKEN"
```

Missing or wrong tokens return `401` and `{ "error": "Unauthorized" }`.

### List training questions

```bash
# everything, with a count per standard
curl -sS https://www.infireinc.com/api/assistant/training \
  -H "Authorization: Bearer $ASSISTANT_API_TOKEN"

# what is assigned to one month, and where that month's quiz pool comes from
curl -sS "https://www.infireinc.com/api/assistant/training?month=2027-01" \
  -H "Authorization: Bearer $ASSISTANT_API_TOKEN"
```

`?month=YYYY-MM` returns `source` (`assigned`, `mixed` or `auto`), `assignedCount`, the questions `assigned` to that month, and `poolSize`.

### Add a month's training questions (monthly routine)

```bash
curl -sS -X POST https://www.infireinc.com/api/assistant/training \
  -H "Authorization: Bearer $ASSISTANT_API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "month": "2027-01",
    "questions": [
      {
        "standard": "13",
        "edition": 2025,
        "question": "What is the main purpose of NFPA 13?",
        "options": ["Design and installation of sprinkler systems", "Fire pump installation", "Standpipe installation", "Alarm design"],
        "correctIndex": 0,
        "explanation": "NFPA 13 is the installation standard for automatic sprinkler systems.",
        "section": "optional, only if you read it in that edition"
      }
    ]
  }'
```

- `month` is required, `YYYY-MM`. All questions in the request are assigned to that month and are used **only** in that month (they never enter the automatic rotation).
- Each question needs `standard` (one of `1, 13, 13R, 13D, 14, 20, 22, 25, 88A, 409`), `edition` (year), `question`, exactly 4 different `options`, `correctIndex` (0 to 3), and `explanation`. `section` is optional; include it only when verified.
- Up to 60 questions per request. A question whose text already exists for that standard is skipped and listed in `skipped`. If `edition` is not the current edition on nfpa.org (see `src/lib/nfpa.ts`), the question is still saved and a message is added to `warnings`.
- Response (HTTP 201): `{ month, created, skipped, warnings, pool: { source, assignedCount, size }, questions }`.
- **How /training uses it:** if a month has 10 or more assigned active questions, the quiz draws only from them. With 1 to 9 assigned, they are used together with the automatic selection. With none, the quiz uses the automatic selection (3 questions per standard from the general bank, rotating month by month). Each attempt picks 10 questions, spread across as many standards as the pool has, in random order. Aim for at least 30 questions (3 per standard, so each attempt covers all ten).
- The change is committed to `src/lib/training-questions.json`; the site updates after the Vercel deploy.

## Blog content rules (for the weekly assistant)

- **Always cite the current NFPA edition published on nfpa.org.** Before writing, open each standard's page (for example https://www.nfpa.org/codes-and-standards/nfpa-13-standard-development/13), read its "Current Edition" line, and cite that edition. The editions the site knows are in `src/lib/nfpa.ts` (verified 2026-12-08). If NFPA has issued a newer edition, use it and update that file.
- Cite a section number only when you have read it in that edition. If you are not sure, cite the standard without a section.
- Florida enforcement: say which Florida Fire Prevention Code edition applies, but name the current NFPA edition as the primary citation.
- Sources: link every NFPA standard you mention to its official nfpa.org page. The site also adds the official link and edition under every article automatically.
- Posts are always listed newest first by `publishDate`, and the blog can be filtered by year and month.

## Training quiz

`/training` is for an active paid subscriber who is signed in. Everyone else sees a short paywall with Subscribe and Sign in. The quiz loads questions from `GET /api/training`, which checks that session. The assistant API `/api/assistant/training` is unchanged and still uses `ASSISTANT_API_TOKEN`. Questions live in `src/lib/training-questions.json`. Manage them in `/admin` → Training, or through the assistant API above. The month's pool is chosen from the calendar month, so it changes on the 1st. Only include a section number when you have checked it in the current edition.

## What Alexis does each week

1. The assistant creates the post, usually as a draft with sources.
2. Alexis opens `/admin` → Blog, reads it, and taps **Publicar** or **Enviar boletín**.
3. **Enviar boletín** emails only subscribers whose status is `active` and who have a PayPal subscription id. Free, pending, cancelled, expired, suspended, and unsubscribed addresses get nothing. Each email has an unsubscribe link. Unsubscribing stops the email; cancelling the PayPal charge is done from `/account`.
4. If Resend is not configured, the button shows the error. It does not say the email was sent.
