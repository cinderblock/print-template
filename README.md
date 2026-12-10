# Print Template

Print onto physical media — **envelopes, labels, and more** — straight from your browser.
Fill in a few fields, get a true-to-size print. Your addresses are saved only on your device
(localStorage); nothing is uploaded.

Built on [`cinderblock/ssg-base`](https://github.com/cinderblock/ssg-base) (React Router 8 SSG +
Vite 8 + TypeScript 7 + Bun). `plans/ssg-base-update.md` records what was taken from the template
and what wasn't.

## Templates

| Template     | Media                            | Status  |
| ------------ | -------------------------------- | ------- |
| #10 Envelope | 9.5 × 4.125 in business envelope | ✅      |
| Avery labels | sheet label grids                | planned |

## How it works

- Each template declares a **paper size** (in inches), a set of **fields**, and a **Preview**
  component that renders the printable layout.
- `PrintArea` shows the preview true-to-size (scaled to fit on screen) and injects an
  `@page { size: <w> <h>; margin: 0 }` rule so it prints at exact physical dimensions.
- Envelopes remember your **return ("from") address** and keep an **address book** of recently
  used **delivery ("to") addresses** — all in `localStorage`.

## Add a template

1. Create `app/templates/<id>/index.tsx` exporting a `TemplateRender` (`id`, `paper`, `fields`,
   `Preview`). Co-locate any CSS (e.g. `<id>/styles.css`).
2. Register it in `app/templates/registry.tsx`.
3. Add its metadata to `app/templates/manifest.ts` (drives the gallery + prerendered routes).

## Develop

```sh
bun install
bun run dev        # http://localhost:5173
```

| Script              | Description                    |
| ------------------- | ------------------------------ |
| `bun run dev`       | Dev server                     |
| `bun run build`     | Build static site and check it |
| `bun run preview`   | Preview the production build   |
| `bun run test`      | Playwright tests               |
| `bun run typecheck` | Type check                     |
| `bun run fmt`       | Format with oxfmt              |

## Deploy

`.github/workflows/ci.yml` checks every push and pull request (format, types, tests, build). On a
push to `master` it then builds for and deploys to **GitHub Pages**, a project page at
`https://cinderblock.github.io/print-template/`.

The subpath is wired via a `BASE_PATH` env var that is set **only in the deploy job**, so local dev
and tests still run at root. React Router writes prerendered pages under the basename;
`react-router.config.ts` moves them up so `build/client` is exactly what deploys. To build the
subpath layout locally: `BASE_PATH=/print-template/ bun run build` (in Git Bash, prefix
`MSYS_NO_PATHCONV=1`, or the path gets rewritten to a Windows one).

### Unknown paths get a real 404

The not-found page (the `"*"` route) is prerendered to `build/client/404.html`, which GitHub Pages
serves with a 404 status for any path that isn't a page or a file. `bun run build` ends with
`scripts/check-build.ts`, which fails the build if `404.html` is missing or isn't the not-found
page.

## Images

The site has no raster images today. If one is added (a photo, a logo), put it in `app/`, not
`public/`, import it with `?picture`, and show it with `<Picture>`:

```tsx
import { Picture } from "~/components/Picture";
import logo from "~/images/logo.png?picture";

<Picture src={logo} alt="Logo" />;
```

The build converts it with [vite-imagetools](https://github.com/JonasKruckenberg/imagetools) to
AVIF, WebP, and a fallback at several widths (the preset is in `vite.config.ts`), and `<Picture>`
renders a `<picture>` with explicit `width` and `height`, lazy by default (`priority` for the
largest image above the fold). `bun run build` fails on an `<img>` without `width` and `height`, or
on a raster image that isn't a `<Picture>` of a `?picture` import. SVGs can be plain `<img>`s, with
`width` and `height`.

## Line endings

Files are LF on disk, even on Windows with `core.autocrlf=true`: oxfmt enforces LF, so
`.gitattributes` checks files out with LF.
