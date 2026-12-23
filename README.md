# alexandersumma.de

Static, bilingual (DE/EN) one-page business card built with Astro. Deployed as plain files to shared hosting.

## Requirements

- Node 26.15.1 or a newer 26 release (see `.nvmrc` and `engines` in `package.json`)
- npm

## Commands

| Command                  | What it does                                                              |
| ------------------------ | ------------------------------------------------------------------------- |
| `npm ci`                 | Install dependencies                                                      |
| `npx playwright install` | Install the Playwright browsers (once)                                    |
| `npm run dev`            | Start the dev server                                                      |
| `npm run build`          | Build to `dist/`                                                          |
| `npm run verify`         | Format check, lint, `astro check`, build, HTML and link validation, tests |

CI runs `npm run verify` in the Playwright Docker image; keep the image tag in `.github/workflows/verify.yml` in step with the installed `@playwright/test`.

## Local Apache (DDEV)

DDEV only serves the finished build from `dist/` through Apache, to check `.htaccess`, redirects, headers and the 404 page. `npm`, the dev server and Playwright run on the host; `verify` and CI never need DDEV.

| Command       | What it does                                                           |
| ------------- | ---------------------------------------------------------------------- |
| `ddev start`  | Start Apache; the site is served at `https://alexandersumma.ddev.site` |
| `ddev stop`   | Stop it                                                                |
| `ddev launch` | Open the site in the browser                                           |

Run `npm run build` first, because `dist/` must exist. Later builds show up without restarting (Mutagen syncs with a delay of about a second).
