# Working rules for this repository

Read `AGENTS.md` first. This Next.js version differs from older ones, so read the guide in `node_modules/next/dist/docs/` before writing framework code.

## End of every round (always, without being asked)
1. Run `npm run check` (typecheck, lint, all tests). Fix failures before going on.
2. Rebuild and restart the server on port 9999. Stop the old one first with `kill $(ps -eo pid,cmd | grep next-server | grep -v grep | awk '{print $1}')`, then `npm run build` and `npx next start -p 9999` in the background.
3. Update `data/progress.json` (steps, tokens, phases) and `docs/DECISIONS.md` for every consequential choice. Each decision has Asked, Options, Chosen, Why, Trade-off (if any) and Lesson lines. The Lesson line teaches the user something reusable.
4. Commit and push to `main` (the user asked for one branch). Never leave work uncommitted.
5. Tell the user what changed and that they can run `npm run update` on their own machine.

## Conventions
- English, plus Farsi under the /fa address prefix (decision D023). Every text the online copy shows is written as { en, fa } and read with t() from useLang(). Internal links use LLink or href() so /fa is kept. Local-only screens (review form, Check all, Decisions, Progress) may stay English. Spanish legal terms stay in Spanish with an explanation in English or Farsi.
- Layout must work right to left: use start/end classes (ms-, me-, ps-, pe-, start-, end-, border-s) instead of left/right. Grids start with grid-cols-1 so long words cannot widen the page on a phone (decision D024).
- Listing data lives in `data/listings/<id>.json`, photos in `data/photos/<id>/`, raw pages in `data/snapshots/<id>/`. Never commit test listings: delete them before committing.
- The "Save to GitHub" button commits data/listings, data/photos, data/snapshots and data/market. data/places.json (places for driving times) is part of the code and changes through normal commits.
- Every number in the laws and taxes guide (`src/data/guide.ts`) carries a source and a checked date. Code never hard-codes a rate elsewhere.
- Run shell commands in documentation on separate lines without trailing `# comments` (zsh passes `#` to npm as an argument).
- Prose style: the idea leads and citations go at the end, no em dashes, no semicolons in prose, no sentence-internal colons, and state claims positively instead of negating first.
