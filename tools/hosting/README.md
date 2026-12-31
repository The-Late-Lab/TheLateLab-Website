# Website storage and release checks

The GitHub Pages workflow assembles the original site first. All release pinning, ZIP audits, encryption checks, and user-facing links remain in place. The last step in the build runs `publish.py` on the generated `_site` directory.

Only the files named in `objects.json` qualify. Their sizes and SHA-256 digests must match. The script probes each matching object on the games host, checks the old references, and removes the verified duplicates from the build output. It never prunes the checkout or a GitHub release. A changed or missing object stays out of the map. A failed probe or unexpected reference stops publication. The existing site continues serving until a successful deployment.

The job summary counts all published files, including workflow downloads. It shows totals per route, allows for tar overhead, warns at 700 MB, and blocks artifacts estimated above 900 MB. The reserve below the [Pages limit](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) protects the entire site. The checkout and workflow downloads can still be substantially larger.

## Keeping releases compatible

* Keep HTML addresses, trailing slashes, loader JS, framework JS, origin, language tables, and form and phone routes on the studio domain. Only the listed data and WebAssembly files change URLs. Preserve retry queries. Serve Unity fallback-compressed files byte for byte without an extra Content-Encoding.
* The Arcade Lab Dev page maps only exact, reviewed scene bundle paths before the QA patcher and existing game cache. Both the phone and the game still run on the studio domain. The shared Release files must remain reachable. A new Dev build can ship in the normal folder. Changed assets stay on Pages until reviewed and added to the manifest.
* Leave the two Tell a Story web builds together on the studio domain. They share book assets, and the speech endpoint allows the original origin. Preserve the original review and media URLs. The direct film download uses an attachment header selected by orientation.
* Only the encrypted Android file is offloaded. Verification and decryption stay in the browser. Keep check.bin, the current PIN process, and the Windows download destination intact.
* Update embeds to the current object URLs or use the stable media pages. A custom 404 page can reopen previously bookmarked MP4 paths in a browser with JavaScript. It cannot redirect an old request made by a media player, fetch, or a download tool.

## Adding or recovering objects

1. Use a pinned, already approved source. Record its Git commit or release and the assembled relative path, exact bytes and SHA-256 in `objects.json`. For ZIP sources also record the archive digest. Each requested basename and size must identify a single entry. Leave private assets, unpublished builds, credentials and signed URLs out of this public repository.
2. Run `python -B tools/hosting/compose.py` from the checkout. Review the output and use it in the existing **site-assets** Raw Compose service in the **thelatelab-games** project. The one-shot seed job verifies every digest before renaming the file. The persistent volume retains prior revisions. The web container reads that volume at `https://games.thelatelab.com/site-assets/<sha256>/<filename>`. It has no direct published ports. Do not modify the shared game server or its other routes.
3. Run `python -B tools/hosting/verify.py --full` **before** publishing. This streams every object, including the movies and encrypted bytes. Check server disk, bandwidth and transfer limits before adding large releases. The games host is a separate availability dependency. Restore the service from the pinned sources if the volume is lost.
4. Run `node --test tools/hosting/test-bundles.mjs`, `python -B tools/hosting/test_publish.py` and all three `tools/test_assemble_*.py` suites. For a complete rehearsal use a fresh assembled `_site` including all workflow downloads, then `python -B tools/hosting/publish.py`. Review the output size. A fresh assembly is required on each run.
5. Publish the reviewed website revision. After Pages goes live, run `python -B tools/hosting/verify.py --pages`. Check video seek and download in both formats, mobile and desktop cold starts, saved preferences, the current controller QR flow, and a scene loaded on demand. Keep old immutable objects for cached pages and rollback.

## Rollback

For a single failed object or group, remove the affected file entries from the manifest, rehearse the full assembly and verify the size budget before deploying. The original assembled files and references return automatically. A full reversal of the split can exceed the Pages limit. Prefer restoring the dedicated volume or restoring individual groups. Avoid replacing files at an existing digest URL.
