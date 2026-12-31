# Current Stealthmate demo

The public /play/stealthmate/ route embeds the Unity build currently published on itch.io. When replacing the upload, update the embed URL in `play/stealthmate/index.html` and verify the game reaches its menu from both entry points. The previous embed URL can return 404 even while [the itch.io listing](https://thelatelab.itch.io/stealthmate) works. The studio homepage lives at `/`. The Stealthmate landing page lives at `/stealthmate/`, with the demo section at `/stealthmate/#play`. Website deployment copies this wrapper. The private Tiny build below is retained only for the unlisted beta.

# Website deployment

Large approved files are served separately from the HTML. See the [storage and rollback guide](tools/hosting/README.md) before changing payloads, movie links, or the Pages budget.

The public repository contains the marketing site and deployment tooling. The game
source remains in the private `The-Late-Lab/Stealthmate-Tiny` repository. Production
JavaScript, fonts, sprites and audio are downloadable by players, as required for a
browser game; authored TypeScript, tests, source maps and Git history are not deployed.

The Stealthmate landing page embeds the demo after the visitor presses **Launch demo**. Its standalone,
shareable URL is `https://thelatelab.com/play/stealthmate/`. Both use the same browser-local
progress. Fullscreen has a standalone-page fallback.

## Publish

GitHub Pages uses **GitHub Actions**, not a published branch. On website pushes to `main`
or a manual dispatch, `.github/workflows/deploy.yml`:

1. Checks out the website and the private game's `main` using a read-only SSH deploy key.
2. Builds the game for `/play/stealthmate/`, without source maps.
3. Runs `tools/assemble-site.mjs` to allowlist the production game files and assemble `_site/`.
4. Uploads only `_site/` as the Pages artifact and deploys it to the existing domain.

No compiled game files are committed to this public repository. The checkout credentials
are not persisted. The workflow does not run on pull requests. Its deploy environment is
`github-pages`; the secret `STEALTHMATE_DEPLOY_KEY` grants read-only access to the game repo.

Website updates deploy automatically. To publish a newer private game release without
changing the website:

```sh
gh workflow run deploy.yml --repo The-Late-Lab/TheLateLab-Website --ref main
```

Revoke the deploy key in the private repo's Settings → Deploy keys and remove the website
secret if this integration is retired. Never add a GitHub token or private key to site files.

## Local verification

## Unlisted micro-demo beta

`https://thelatelab.com/play/stealthmatebeta/` contains the reviewed beta commit pinned in
the deployment workflow. Production still builds the private game's `main` separately.
The beta is not linked in navigation or the sitemap and has `noindex, nofollow` metadata.
This is an unlisted public URL, not authentication: anyone with the URL can play it.
Promoting a beta requires an explicit production release; deploying the website does not
replace the normal micro-demo with beta code.

## Local verification

Build the private game with `VITE_PUBLIC_BASE=/play/stealthmate/`, then from this repo:

```sh
node tools/assemble-site.mjs /absolute/path/to/Stealthmate-Tiny/dist _site
python -m http.server 4160 --directory _site
```

Open `http://localhost:4160/`, `/stealthmate/#play` and `/play/stealthmate/`. Use a fresh output directory for each
assembly. `_site/` and `private-game/` are ignored by Git.


## Arithmancer WebGL beta

The unlisted route `/betas/arithmancer/` is assembled from a compiled Unity player attached to the immutable GitHub prerelease named in `betas/arithmancer.release.json`. The workflow downloads that exact asset, verifies its SHA-256 and allowlists runtime files with `tools/assemble-arithmancer.py`. Game source, debug symbols, source maps, metadata and build working folders are not published or committed here.

The responsive Unity template fills the available canvas area: wide desktop windows use landscape, upright phones use portrait, and rotation/narrow windows reflow without stretching. Shared-phone portrait uses stacked, opposed-player boards; solo bot practice keeps both readable from one side. The loader requires an explicit Play action for browser audio, caps render DPI at 2, and uses gzip decompression fallback for static Pages hosting. A beta URL is public to anyone with the link, not an access-controlled environment.

To update, publish a new reviewed player prerelease asset and change the release tag, asset name and checksum in the manifest. Never replace an existing asset in place. Roll back by restoring the previous manifest. No navigation or sitemap link is added for this beta.

Player archives version their `Build/` and `StreamingAssets/` URLs under the release tag, with matching URLs in `index.html`. This keeps cached executables and localization catalogs from crossing releases while the page URL and browser save location stay stable.

## Studio homepage

The four game links live in `index.html`. The page uses `assets/studio/home.css`
and locally hosted assets. Each game has a still and a muted WebM gameplay preview
in `assets/studio/`. The shelf rotates through visible previews one at a time.
Choosing a preview switches to manual playback. Reduced motion and data saver
preferences disable autoplay. Browsers without VP9 support keep the stills.
The old homepage fragments for Play, Media and
About forward to the Stealthmate page with the query string intact.

* Potion artwork by 7Soul1, from AntumDeluge’s [CC0 Potion Icons](https://opengameart.org/content/cc0-potion-icons), archive `potion-7soul1_20201212.zip`, folder `32x32`. The violet tint is applied in CSS.
* The homepage uses locally hosted Latin variable fonts from Fontsource, Fraunces 5.3.2 for headings and Source Sans 3 5.3.2 for interface text. Keep each SIL Open Font License in assets/studio alongside the corresponding WOFF2 file.
* `assets/studio/social.png` is a 1200 × 630 preview of the studio shelf.


## Warmaw overview

`/warmaw/` is an unlisted, bilingual (English, `?lang=es` Spanish) overview of Warmaw: noindex, not in the
sitemap and not linked from the homepage (the assembler fails if any of that changes). Its play buttons open the
WebGL build hosted on the studio games site, `https://games.thelatelab.com/warmaw/` (Dokploy, see TheLateLab.Dev
`Tools/GamesSite`), so no game files live here. The assembler publishes only the files listed for it in
`tools/assemble-site.mjs`; add new images there too.
