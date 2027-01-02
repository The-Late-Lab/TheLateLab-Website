# Website

## Verification and handoff for Website

Read README.md and tools/assemble-site.mjs. Keep publication allowlisted. Use only public sample pages and fixtures in pull request checks. Preserve existing access restrictions.

Run applicable checks from the repository root.

```text
node --check learn/curso.js
python -B tools/check_public.py
python -B tools/browser_smoke.py
```

Use the dependencies in .github/workflows/offline-checks.yml. On Windows use --edge if available. Verify each game link, the demo iframe and the course transcript on mobile and desktop. State when the iframe content was mocked.

Record the starting revision, target, executed checks, remaining gaps and paths to proof. Preserve unrelated work. Distinguish source checks, actual runtime behavior and live device checks.

## Code Review Rules

Flag claims based on stale artifacts, skipped tests or a different release variant. Keep sensitive data out of logs and shared evidence.
