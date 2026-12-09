# Infire Inc. — infireinc.com

Fire protection engineering site for Infire Inc. in Miami. Next.js 14 App Router, deployed on Vercel from the `main` branch. Project and blog content live in JSON files in this repo. There is no database.

The public site and blog are free to read. The weekly newsletter and the Training quiz are only for subscribers whose status is `active` and who have a PayPal subscription. Members sign in at `/account` with an email link and can cancel there.

## Admin

Open `/admin` on a phone or computer. The password is `ADMIN_PASSWORD` in Vercel, not in this repo. From there Alexis can:

- upload an Excel or CSV of projects (name and address required)
- review draft projects, edit them, and publish or delete them
- write, publish, and delete blog posts
- send a published post as the newsletter
- see subscribers, export CSV, and add or remove someone
- see which integrations are configured, without showing secret values

Publishing writes to GitHub and Vercel redeploys. The public page updates when that deploy finishes.

## Assistant API

An outside assistant fills draft projects and creates the weekly post. The site does not call an LLM. Requests use `Authorization: Bearer $ASSISTANT_API_TOKEN`.

The assistant must cite the current NFPA editions from nfpa.org in every post (see "Blog content rules" in docs/SETUP.md).

See [docs/SETUP.md](docs/SETUP.md) for every environment variable and for copy-paste curl examples.

## Local development

```bash
npm install
npm run dev
```

Without `GITHUB_TOKEN`, saves go to the local JSON files. Set `ADMIN_PASSWORD`, `SESSION_SECRET` (16+ characters), and `ASSISTANT_API_TOKEN` in `.env.local` before using `/admin`.
