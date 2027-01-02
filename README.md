# Current Stealthmate demo

The public /play/stealthmate/ route embeds the Unity build currently published on itch.io. When replacing the upload, update the embed URL in `play/stealthmate/index.html` and verify the game reaches its menu from both entry points. The previous embed URL can return 404 even while [the itch.io listing](https://thelatelab.itch.io/stealthmate) works. The studio homepage lives at `/`. The Stealthmate landing page lives at `/stealthmate/`, with the demo section at `/stealthmate/#play`. Website deployment copies this wrapper.

# Website deployment

Large approved files are served separately from the HTML. See the [storage and rollback guide](tools/hosting/README.md) before changing payloads, movie links, or the Pages budget.

The Pages workflow uses the website checkout and the remaining pinned game archives.
It assembles an allowlisted directory, checks the retired routes, verifies object URLs
and enforces the size budget before it publishes. The current Stealthmate embed is
independent of the private Tiny repository. Website publication no longer reads its deploy key.

## Retired Stealthmate previews

The November WebGL preview, Paper and Tiny were retired on December 30, 2026.
The three old entry pages forward to `/play/stealthmate/`. Keep the Android signup
page at `/stealthmate/beta/` separate. The two old release manifests and the private
Tiny source revision recorded at website commit `85cfd61` are historical references only.
Neither the preview archives nor the Tiny build are included in new deployments.

## Local verification

Use a fresh output directory. The initial assembly includes the redirects, the
itch.io wrapper and the Android signup page. The workflow adds other game releases later.

```sh
node tools/assemble-site.mjs _site
node tools/check-stealthmate-routes.mjs _site
python -m http.server 4160 --directory _site
```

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

## Publication checks

Add approved art, fonts and shelf media by exact repository path to tools/public-assets.json.
The assembler ignores unlisted extras in assets and arcade-lab/shelf. It rejects symbolic
links in listed paths. Run node --test tools/test_public_assets.mjs before shipping.
A file committed to this public repository is already public, even when excluded from
the deployed website. Keep private builds, contact data, credentials and draft media out.
Use access-controlled hosting for confidential reviews. Search exclusion only reduces discovery.

Run the offline checks in AGENTS.md. Browser tests mock embedded third-party content.
Deployment is limited to main. Review changes to pinned action commits before updating.
