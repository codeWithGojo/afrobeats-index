# AFR/INDEX 2.0: checkpoint report, 22 December 2026

Branch `feat/afr-index-2-stage-1`, based on `main` at 6ac1872. Database changes were applied on 22 December 2026 after the owner approved them; see `database/proposals/README.md`.

## Summary

Stages 1 and 2 are done for everything fixable in the repository. Stage 3 has new rank history, discographies and release pages. Stages 4 to 7 are not finished; see "Not done".

## Issue register

| Class | Issue | Status |
|---|---|---|
| Critical bug | The nightly data job failed on 17, 18, 19, 20 and 22 December. The runs of 19, 20 and 22 December stopped at the pre-publish tests: the job rebuilt the release table but not the stream table made from it (373 against 372). | Fixed and simulated locally; confirm on the next scheduled run |
| High | Public Last.fm, waitlist, sponsor and usage endpoints had no request limits | Fixed, best effort per server instance |
| High | Spotify refresh token could be kept in localStorage | Fixed: current tab only; old copies are deleted |
| High | No content security, MIME-type or referrer headers | Partly fixed: a limited policy is in place; a full script policy needs nonces or hashes for inline scripts |
| High | Five SQL setup files were missing from the live project, so personal stats, My Index and sponsors could not store data | Applied |
| High | `anon` and `authenticated` held unneeded table privileges | Applied |
| Medium | Onboarding and Lite prompts covered each other on a first visit | Fixed in code; not replayed as a first visit in the browser |
| Medium | Rank history hid gaps poorly and was hard to read on phones | Rebuilt |
| Medium | AGENTS.md was publicly downloadable | Excluded from the next deployment. `/lib/*.cjs` source files are still public; they contain no keys |
| Medium | Template owners could edit their own copy count | Applied |
| Medium | One shared ADMIN_TOKEN for admin functions | Open: needs named admin accounts |
| Medium | 50 editorial reviews were 77 days old; some source readings are stale | Needs editorial work |
| Low | Interface text of 7 to 10px | Raised to 11px in 277 places |
| Missing feature | Discographies and release pages | Added |
| Missing feature | Track search | Open |
| Design improvement | Gradient text, glow and stripe backgrounds, kickers above headings (Impeccable) | Open |
| Infrastructure | Payment provider and newsletter delivery were not configured on the live site | Needs the owner |

## Features added

- Rank history: #1 at the top, peak rank, no lines across missing editions, touch and button selection, table on desktop and rows on phones.
- Discography for all 50 ranked artists: 4,788 releases from stored Apple Music records, matched by reviewed Apple ID. Filter, search and sort.
- Release pages with the official Apple Music preview player, one at a time, and a link out.

Known limits: Apple returns at most 200 releases, which affects six artists. Some track lists are partial. Both are stated on the page. Compilations are not a separate type. Spotify's album endpoint was not used.

## Test results

- Untouched `main`: 214 of 214 passed.
- This branch: 230 of 230 passed. 16 tests are new.
- Simulated nightly job: only the stream history file changed, and all 223 tests at that point passed.
- Production build: passed.
- Sideways scrolling: none at 360, 390, 430, 768, 1024 and 1440px on 14 pages, plus two new-feature pages.
- `npm audit --omit=dev`: 0 vulnerabilities.
- Proposed SQL: ran in a throwaway local Postgres with the expected permissions, then applied to Supabase except `003`.
- Lint and type-check: the repository has neither configured, so none was run.
- Not run: screen reader, full contrast audit, Lighthouse or other performance measurement, real phones, Vercel preview.

## Database changes

See `database/proposals/README.md` for what was applied and what was held back.

## External setup still needed

Leaked-password protection, payment provider keys and amount, newsletter delivery, and a Vercel Firewall rate-limit rule.

## Not done

- Stage 3: broader homepage and artist header redesign; Spotify catalogue.
- Stage 4: track search, chart movement and historical comparison work. Existing compare, follow and share features were kept but not improved.
- Stage 5: editorial dashboard and corrections review. The existing data health page was kept.
- Stage 6: payment and newsletter testing against sandbox accounts; named admin accounts.
- Stage 7: the checks listed as not run above.

## Next steps, in order

1. Review this branch on a Vercel preview, then merge it and watch the next nightly run.
2. Decide the listening-history limit, then apply `003_listening_retention.sql`.
3. Build track search and historical comparisons.
4. Replace the shared admin token and add the editorial dashboard.
