# Infire setup

The public site is https://infireinc.com. Content changes are commits to `alexis88cu/infire-site` on `main`. Vercel redeploys from that branch. Subscriber emails are encrypted before they are committed, because this repository is public.

The site does not generate blog posts. Remove `ANTHROPIC_API_KEY`, `CRON_SECRET`, `NEWSLETTER_SECRET`, and `RESEND_AUDIENCE_ID` from Vercel if they are still set. Nothing reads them.

## Environment variables

Set these in the Vercel project `infire-site` (Settings → Environment Variables), then redeploy.

### Admin login

| Name | Where to get it |
| --- | --- |
| `ADMIN_PASSWORD` | Choose a long password (12+ characters). This is the password itself, not a hash. The server hashes it before comparing. |
| `SESSION_SECRET` | Run `openssl rand -base64 32` and paste the result. At least 16 characters. It signs the admin cookie and encrypts the subscriber list. Do not change it after subscribers exist, or the list cannot be read. Export the CSV from the admin first if you must rotate it. |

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
| `FROM_EMAIL` | An address on a domain you verify in Resend, for example `newsletter@infireinc.com`. |
| `ADMIN_EMAIL` | Optional. Where a copy of new paid signups is sent, for example `info@infireinc.com`. |
| `NEXT_PUBLIC_SITE_URL` | Optional. Defaults to `https://infireinc.com`. |

Verify `infireinc.com` in Resend, then add the DNS records Resend shows (SPF and DKIM) in Cloudflare for `infireinc.com`. Wait until Resend says the domain is verified. Until `RESEND_API_KEY` and `FROM_EMAIL` are both set, the admin newsletter button returns an error and does not pretend the email went out.

### PayPal

The displayed price is configurable. The amount PayPal charges is the price of the plan.

| Name | Where to get it |
| --- | --- |
| `NEXT_PUBLIC_PAYPAL_CLIENT_ID` | PayPal Developer → Apps & Credentials → Live app → Client ID. The browser uses this. |
| `PAYPAL_CLIENT_ID` | Same Client ID. The server uses it. If you set only the public one, the server falls back to it. |
| `PAYPAL_CLIENT_SECRET` | Same app → Secret. Server only. Never prefix it with `NEXT_PUBLIC_`. |
| `NEXT_PUBLIC_PAYPAL_PLAN_ID` | PayPal → create a Product, then a Plan billed once a year. Copy the Plan ID (`P-…`). |
| `PAYPAL_PLAN_ID` | Same Plan ID. The server rejects subscriptions for a different plan. |
| `PAYPAL_WEBHOOK_ID` | PayPal → Webhooks → add `https://infireinc.com/api/paypal/webhook`. Events: `BILLING.SUBSCRIPTION.ACTIVATED`, `BILLING.SUBSCRIPTION.CANCELLED`, `BILLING.SUBSCRIPTION.EXPIRED`, `BILLING.SUBSCRIPTION.SUSPENDED`. Copy the Webhook ID. |
| `PAYPAL_ENV` | `live` or `sandbox`. Defaults to `live`. Sandbox credentials only work with `sandbox`. |
| `NEXT_PUBLIC_NEWSLETTER_PRICE` | Optional. Number shown on the subscribe page. Defaults to `5`. Match it to the PayPal plan. |

A person is marked as a paid subscriber only after the server asks PayPal for that subscription and PayPal says `ACTIVE`, and the plan id matches. Cancellation, expiry, and suspension arrive through the webhook. The newsletter send checks PayPal again before emailing anyone who has a subscription id.

Free signups are stored and can read the site (everyone can). They do not get the newsletter.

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
      { "title": "NFPA 13", "url": "https://www.nfpa.org/codes-and-standards/nfpa-13" }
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
  -d '{ "status": "published", "sources": [{ "title": "NFPA 13", "url": "https://www.nfpa.org/codes-and-standards/nfpa-13" }] }'
```

### List posts

```bash
curl -sS https://infireinc.com/api/assistant/posts \
  -H "Authorization: Bearer $ASSISTANT_API_TOKEN"
```

Missing or wrong tokens return `401` and `{ "error": "Unauthorized" }`.

## What Alexis does each week

1. The assistant creates the post, usually as a draft with sources.
2. Alexis opens `/admin` → Blog, reads it, and taps **Publicar** or **Enviar boletín**.
3. **Enviar boletín** emails only active paid subscribers. Each email has an unsubscribe link. Free visitors are not emailed.
4. If Resend is not configured, the button shows the error. It does not say the email was sent.
