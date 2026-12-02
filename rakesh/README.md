# Rakesh naming ceremony invitation

The phone-first invitation follows one camera through a South Indian courtyard built in Three.js. Sunitha and Srihari’s invitation copy, date, and venue live in `src/invite.config.ts`. The corner flowers and illustrated cradle are the WebGL fallback.

## Run locally

From the repository root, use Node 22 and run these commands.

```sh
npm ci
cd rakesh
npm ci
npm run build
npm run check
npm run dev
```

Install the Playwright Chromium browser with `npx playwright install chromium` if it is missing. The check uses a temporary local preview and saves 390 × 844 captures under `qa/`.

## Preview and export modes

| Mode | What it shows |
|---|---|
| `?test` | Phone tester and the current WebGL tier. A hosted deployment stores the report. A local test offers a download. |
| `?q=low`, `?q=mid`, `?q=high` | Fixed quality tier. The ordinary invite chooses a tier after the opening tap. |
| `?nowebgl` | Illustrated fallback with the same invitation and controls. |
| `?video` | Automatic presentation with the page controls hidden. |
| `?og` | Wide frame of the cradle without invitation UI. |

Use `npm run og` to render the 1200 × 630 link-preview PNG from the production build. Run `npm run build` again to include the new PNG in `dist/`.

With FFmpeg on `PATH`, use `npm run record` for a 540 × 960 MP4. Add `-- --quick` for a 360 × 640 recording or `-- --sample` for a seven-second test. Both full versions use a fixed 24 fps capture clock and the currently configured music. Recordings are written to `recordings/` and stay local.

Run `npm run profile` for 390 × 844 Chromium measurements across the three tiers at 4× CPU throttling. The baseline, results, and screenshot review are in [3D-AUDIT.md](3D-AUDIT.md).

## Admin and Netlify

Select **Sunitha & Srihari · Naming ceremony (3D garden)** in Admin. Change the chapter holds, glide, or start delay, or replace the placeholder MP3 with a file under 4 MB. Use **Save** for a draft and **Deploy** to write the approved settings and music to GitHub. The shared scratch and replay holds are present for schema compatibility.

The Netlify branch is `Rakesh` with an empty base directory. The registry lists the site as **No Netlify site yet**. Once a site is provisioned, add its URL to `../invites.json`, `../scripts/pull-autotest.mjs`, and the root README.
