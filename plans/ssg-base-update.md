# print-template: catch up with ssg-base

Plan path: `plans/ssg-base-update.md`

## Goal

Bring print-template up to date with `cinderblock/ssg-base` master `c1faa1f`,
adopting what fits a print-template site and skipping or adapting what clashes.
Requested by Cameron on 2026-12-10 (via an orchestrating T3 thread).

## Environment

- Worktree `C:\Users\camer\.t3\worktrees\print-template\ssg-base-update-4ce12e9743c08d85`,
  branch `ssg-base-update`, from local `master` (`34c6192`).
- Template (read only): `C:\Users\camer\git\Personal Projects\ssg-base`; its
  `plans/template-modernization.md`, `plans/image-optimisation.md`, and
  `plans/workers-static-assets.md` explain each change.
- Repo `cinderblock/print-template` is **public**. Nothing business-related
  goes in it.
- Heavy work runs through `~/.srm/bin/srmctl run`.

## Is it built from ssg-base?

Yes: the first commit is `b6649ec Scaffold from cinderblock/ssg-base`, and the
layout (`app/root.tsx`, `routes/404.tsx`, oxfmt, lefthook, Playwright config)
is the template's.

## How it's hosted today

**GitHub Pages**, project page at https://cinderblock.github.io/print-template/
(`build_type: workflow`, no custom domain). `.github/workflows/deploy.yml`
builds with `BASE_PATH=/print-template/` and deploys with
`actions/deploy-pages`. There is no Cloudflare config: nothing in
`ops/cloudflare/config/**` mentions print-template.

## Decisions

### Adopted

- **`.gitattributes` `* text=auto eol=lf`**: oxfmt enforces LF, so a Windows
  worktree with `core.autocrlf=true` otherwise fails `fmt:check` everywhere.
- **Real 404**: prerender the `"*"` route at `/404` and move it to
  `build/client/404.html`. GitHub Pages serves a site's `404.html` with a 404
  status for unknown paths, just as Workers does. Replaces the workflow's
  `cp index.html 404.html` (which served the home page's HTML for every
  unknown path).
- **`scripts/check-build.ts`** after `react-router build`: 404 check plus the
  image checks, unchanged except for comments naming GitHub Pages.
- **Dependencies at current versions** (the template's set plus this
  project's), including TypeScript 7 and `@types/bun` (for `check-build.ts`).
- **`resolve.tsconfigPaths`** in Vite replaces the hand-written `~` alias.
- **`@fontsource-variable/inter/index.css`** import, which `vite/client` types
  as CSS; deletes `app/globals.d.ts`.
- **Generated `Route` types** for the 404 page's `meta` (the template's file).
- **Image pipeline**: `vite-imagetools` `?picture` preset, `app/images.d.ts`,
  `<Picture>`, and its component tests. The site has no raster images today
  (only SVG favicons and an inline SVG mark), so nothing uses `<Picture>` yet;
  the infrastructure is there so the build check's advice ("use `<Picture>`
  with a `?picture` import") is actionable when a template gains a photo or
  logo. The global `img` rule already matches the template's.
- **CI action versions**: `checkout@v7`, `upload-artifact@v7` (Playwright
  report on failure), `upload-pages-artifact@v5`, `deploy-pages@v5`.

### Adapted

- **CI checks, Pages deploys from Actions.** The template's CI deploys nothing
  because Cloudflare builds from git. GitHub Pages has no git-connected
  builder, so the workflow (renamed `ci.yml`) has a `ci` job on every push and
  pull request, and a `pages` job that builds and deploys only on a push to
  `master`, after `ci` passes. Pull requests now get checks, which they didn't.
- **Basename flattening moved into `buildEnd`.** With `BASE_PATH` set, React
  Router writes pages under `build/client/print-template/`; the workflow used
  to copy them into `_site/`. `react-router.config.ts` now moves them up to
  `build/client/` itself, so `build/client` is exactly what deploys in both
  modes and `check-build.ts` checks the real artifact. The workflow's assemble
  step, the `.svg` copy, and the `_site/` ignore go away.
- **Prerender list**: `getStaticPaths()` (static routes) plus each
  `/template/:id` (dynamic, so `getStaticPaths` can't list them) plus `/404`.

### Skipped

- **Workers static assets** (`wrangler.jsonc`, `public/_headers`,
  `bun run preview` = `wrangler dev`, the `hosting` Playwright project, the
  README's Workers section). The site is on GitHub Pages, which ignores
  `_headers` and has no `not_found_handling`/`html_handling` settings, so
  adopting them now would test a host the site doesn't use. `bun run preview`
  stays `vite preview`. The cutover is written up below for when Cameron
  wants it.
- **Icons and social meta** (`app/site.ts`, `pageMeta()`, `bun run icons`,
  `og.png`, apple-touch-icon): the project has its own branded light/dark
  favicons, and `pageMeta()` needs a production origin with canonical URLs,
  which would change with a cutover. Worth doing with the cutover.
- **Port 5173** for the dev server: the template keeps it too (noted there as
  out of scope); left for a template-level fix.

## Workers cutover (not applied; needs Cameron)

Nothing here is applied. Cameron picks the hostname; it's `<host>` below.
Blocking question: open question 1.

1. **This repo** (one commit, merged only after step 3 serves the site):
   - add the template's `wrangler.jsonc` with `"name": "print-template"`,
     `public/_headers`, `tests/hosting.spec.ts`, the `hosting` Playwright
     project, `wrangler` dev dependency, `preview: wrangler dev`,
     `deploy: wrangler deploy`, `.wrangler/` in `.gitignore`. Take
     `_headers` and `hosting.spec.ts` from ssg-base `18c40d7` or later: no
     `immutable` rule for `/assets/*` (it also pinned the 404 of a missing
     asset for a year), and the 304-revalidation test in its place;
   - drop `BASE_PATH` (`basename`, Vite `base`, the flattening in `buildEnd`)
     and the workflow's `pages` job;
   - README Deployment section from the template.
2. **ops** (`cloudflare/config/projects/print-template.yaml`, new file; or an
   entry in the zone's existing file, e.g. `isozilla/tacklind.yaml` for a
   `tacklind.com` subdomain):

   ```diff
   +# yaml-language-server: $schema=../schema.json
   +# Print Template: print onto envelopes and labels from the browser
   +# (cinderblock/print-template). Static site on Workers static assets,
   +# deployed by Workers Builds from the repo's master; ops provisions the
   +# empty worker and routes the domain to it.
   +
   +- domain: <host>
   +  worker:
   +    name: print-template
   +    external: true
   +    provision: true
   ```

   (Add `www: redirect` only if `<host>` is an apex domain.)

3. **Cloudflare dashboard** (after ops is applied):
   1. https://github.com/settings/installations → **Configure** on
      Cloudflare Workers and Pages → make sure `cinderblock/print-template`
      has access.
   2. `https://dash.cloudflare.com/<account-id>/workers/services/view/print-template/production/settings`
      → **Build** → **Connect**: Git account `cinderblock`, repository
      `print-template`, production branch `master`, build command
      `bun run build`, deploy command `bunx wrangler deploy`, Previews
      builds on with preview command `bunx wrangler preview`, path `/`,
      the account's Workers Builds token, no variables, build caching on.
   3. Push to `master`; check `https://<host>/` is 200 and
      `https://<host>/nope` is 404.
4. **GitHub Pages**: once `<host>` serves, either keep Pages as a mirror or
   turn it off (repo Settings → Pages). If off, the old URL 404s; there is no
   redirect from `github.io`.

Merging this branch doesn't affect a cutover or the live site: it keeps the
GitHub Pages deploy and only changes how the artifact is assembled (verified
locally below).

## Steps

1. [x] Confirm the template origin and hosting.
2. [x] `.gitattributes` (`cd70b9f`).
3. [x] Side fix: favicons under the base path (`1351e0f`).
4. [x] Dependencies, `tsconfigPaths`, fontsource import, 404 types, image
       pipeline (`f807f46`).
5. [x] Real 404, `check-build.ts`, `buildEnd` flattening, CI workflow,
       README.
6. [x] Checks: fmt:check, typecheck, build at root and with `BASE_PATH`
       (both pass the build check), Playwright 48 tests in Chromium,
       Firefox, and WebKit.
7. [x] Cameron (2026-12-10): push and merge; stay on GitHub Pages for now.
8. [x] Fast-forwarded `master` to `deb4132`; CI run 48662776803 passed
       (`ci` and `pages`). Live: `/` 200, `/nope` and `/deep/nope` 404 with
       the not-found page, favicons under `/print-template/` 200. Pages
       still 301s `/addresses` to `/addresses/` (its directory redirect,
       as before), which then serves 200.

## Findings

- **Live favicons were broken**: the site linked `/favicon-*.svg`, which on
  the project page is `cinderblock.github.io/favicon-*.svg` (404). Now
  `${import.meta.env.BASE_URL}favicon-*.svg`.
- With a basename, React Router writes pages under
  `build/client/print-template/` and its SPA fallback as
  `build/client/index.html` (`__spa-fallback.html` without one); assets and
  `public/` files land in `build/client/` itself. `buildEnd` moves the pages up,
  so the home page replaces the fallback.
- `check-build.ts` checked asset URLs against `/assets/`; under the base path
  they're `/print-template/assets/`, so it now reads `BASE_PATH` too.
- In Git Bash, `BASE_PATH=/print-template/` is rewritten to
  `C:/Program Files/Git/print-template/` for native programs, and prerender
  fails ("Refusing to prerender ... does not start with the basename"). Prefix
  `MSYS_NO_PATHCONV=1`. CI (Linux) is unaffected.
- Verified the subpath build with a local server that mimics GitHub Pages
  (`dir/index.html`, `404.html` with a 404 for anything else): `/`,
  `/addresses`, `/template/envelope-10` 200; `/nope` and `/deep/nope` 404
  with the not-found page; all hydrate; favicons 200.
- `actions/upload-pages-artifact@v4+` leaves out dotfiles, and a workflow
  deploy never runs Jekyll, so the old `.nojekyll` step is gone.
- The `[webkit] 404 Page` test failed once under heavy machine load (dev
  server's first compile of the route took over 5 s); it passed 3/3 alone.
- This worktree checked files out CRLF even after `.gitattributes` and
  `git checkout-index --force --all`; converting the working files to LF fixed
  `fmt:check`. `git status` still lists them as modified (stale stat), but
  `git diff` shows nothing.

- CI on `022d6d4` (run 48663208494) hit two GitHub-side failures, neither
  from the code: (1) runner image `ubuntu-26.04` `20261207.23.1` had only
  `packages.microsoft.com` in apt, so `playwright install --with-deps` failed
  ("E: Unable to locate package fonts-unifont", and others); image
  `20261129.15.1` works. Affects every ssg-base site's CI if it rolls out. (2)
  Rerunning the deploy: attempt 2 "No artifacts named "github-pages" were
  found" right after a successful upload, then attempt 3 "Multiple artifacts
  named "github-pages" were unexpectedly found ... Artifact count is 2". Once
  that happens, re-runs of the same run can't deploy; start a new run instead
  (`gh workflow run ci.yml --ref master`). Run 48664579716 did, and passed.

## Open questions

None. Workers cutover: not now (Cameron, 2026-12-10: stay on GitHub Pages);
the section above stays as the recipe for later.

## Things not to do

- Don't touch Cloudflare, ops, ssg-base, or the live site.
- Don't push without asking.
