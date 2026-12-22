# alexandersumma.de

Static, bilingual (DE/EN) one-page business card built with Astro. Deployed as plain files to shared hosting.

## Requirements

- Node 24.13.0 (see `.nvmrc`; Astro needs an even Node version >= 22.23.4)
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
