# Publishing aiqona.co on GitHub Pages

The site is hosted free on GitHub Pages: no badge, free HTTPS, and it publishes itself
whenever a file changes.

## What's in this folder

| Path | What it is |
|---|---|
| `public/` | The website itself. This is what visitors see. |
| `public/assets/news.js` | The News posts. Edit this to add news (instructions at the top of the file). |
| `public/assets/i18n-ar.js` | The Arabic text. |
| `public/CNAME` | Tells GitHub the site lives at aiqona.co. Don't delete it. |
| `scripts/update-steam.mjs` | Fetches the current key art and screenshots from your Steam page. |
| `.github/workflows/publish.yml` | Publishes the site on every change, and every day at 06:00 Riyadh time to pick up new Steam images. |

`netlify/`, `netlify.toml` and `.claude/` are leftovers from Netlify and previewing; they are not uploaded.

## Updating the site

**From your web browser (easiest, anyone on the team):**
1. Open the repository on github.com and go to the file, e.g. `public/assets/news.js`.
2. Click the pencil icon, make the change, then click **Commit changes**.
3. The site updates within about a minute. Progress shows under the **Actions** tab.

**Steam images:** nothing to do. Upload new key art or screenshots on Steam and the site shows them
the next morning. To update right away: **Actions > Publish website > Run workflow**.

**Press article links:** add each URL to the `url: ""` lines in the `OUTLETS` list in `public/main.js`.

## Contact form

Messages are sent through Web3Forms (free, 250 messages a month) to the email that created the access key.
The key is the `FORM_KEY` line near the end of `public/main.js`. It is meant to be public.
If the key is missing or Web3Forms is down, the form opens the visitor's email app instead.

## Domain (GoDaddy > aiqona.co > DNS)

| Type | Name | Value |
|---|---|---|
| A | `@` | `185.199.108.153` |
| A | `@` | `185.199.109.153` |
| A | `@` | `185.199.110.153` |
| A | `@` | `185.199.111.153` |
| CNAME | `www` | `<your GitHub username>.github.io` |

**Don't touch anything else.** Your Google email depends on the MX and TXT records, and keep GoDaddy's nameservers.
HTTPS is turned on in the repository under **Settings > Pages > Enforce HTTPS** once the certificate is ready.
