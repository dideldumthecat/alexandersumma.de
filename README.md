# alexandersumma.de

Static, bilingual (DE/EN) one-page business card built with Astro. Deployed as plain files to shared hosting.

## Requirements

- Node 26.15.1 or a newer 26 release (see `.nvmrc` and `engines` in `package.json`)
- npm

## Commands

| Command                  | What it does                                                            |
| ------------------------ | ----------------------------------------------------------------------- |
| `npm ci`                 | Install dependencies                                                    |
| `npx playwright install` | Install the Playwright browsers (once)                                  |
| `npm run dev`            | Start the dev server                                                    |
| `npm run build`          | Build to `dist/`                                                        |
| `npm run validate:html`  | Validate the HTML in `dist/`                                            |
| `npm run validate:links` | Check the internal links in `dist/`                                     |
| `npm run verify:quick`   | Format check, lint, `astro check`, build, validation, tests in Chromium |
| `npm run verify`         | The same, with the tests in all three browsers                          |

CI runs `npm run verify` in the Playwright Docker image.

## Deployment

A push to `main` deploys the verified `dist/` with `rsync`, after the `verify` job has passed. Pull requests only run `verify`.

The GitHub environment `production` needs these secrets:

| Secret        | Content                            |
| ------------- | ---------------------------------- |
| `SSH_KEY`     | Private key for the deployment     |
| `KNOWN_HOSTS` | `known_hosts` entry of the server  |
| `SSH_HOST`    | Server host name                   |
| `SSH_USER`    | SSH user name                      |
| `DEPLOY_PATH` | Absolute path of the target folder |

`rsync` runs with `--delete`: everything else in the target folder is removed.

## Updates

Dependabot opens grouped pull requests once a month, but leaves Playwright alone. Update it by hand in one commit: `npm install -D @playwright/test@<version>` and the image tag in `.github/workflows/ci-deploy.yml` to the same version.

## Local Apache (DDEV)

DDEV only serves the finished build from `dist/` through Apache, to check `.htaccess`, redirects, headers and the 404 page. `npm`, the dev server and Playwright run on the host; `verify` and CI never need DDEV.

| Command       | What it does                                                           |
| ------------- | ---------------------------------------------------------------------- |
| `ddev start`  | Start Apache; the site is served at `https://alexandersumma.ddev.site` |
| `ddev stop`   | Stop it                                                                |
| `ddev launch` | Open the site in the browser                                           |

Run `npm run build` first, because `dist/` must exist. Later builds show up without restarting (Mutagen syncs with a delay of about a second).
