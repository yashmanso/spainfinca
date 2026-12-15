# Spain Finca Finder

A private tool for a long house search in southern Spain. You send it listings from idealista (or any other property site). It reads the price, sizes, land, conditions, map position and photos, puts every house on a map, finds the nearest supermarkets, kindergartens, schools and international schools, and keeps a history of price changes. A separate tab explains the laws, regulations and taxes for buying a rural finca or village house in Andalusia and moving to Spain.

Everything is stored as plain files in this repository, so GitHub is the backup and the history.

## Run it

Paste each command on its own line.

```bash
npm install
```

```bash
npm run serve
```

This builds the app and serves it at http://localhost:9999. Later, to get the newest version and restart in one step:

```bash
npm run update
```

## Add a listing

1. Open the **Add listing** tab and drag the “Send to Finca Finder” button to your bookmarks bar (once).
2. Open a listing on idealista and click the bookmark. A review form opens in a new tab.
3. Check the values, pick the view photo and the house photo, and save.
4. Press **Save to GitHub** in the header to commit and push.

Sending a listing you already saved updates it, and every change (for example a price drop) goes into its history. The bookmarklet is needed because idealista blocks automatic downloads (see the Decisions tab, D002). For smaller agency sites you can also paste the link.

## Farsi

Add `/fa` to any address for the Farsi version, for example https://spainfinca.vercel.app/fa or http://localhost:9999/fa/guide. It runs right to left. Links keep you in Farsi. Remove `/fa` to go back to English.

## Tabs

- **Map**: all houses on a street or satellite map, with filters. Dashed circles mean the site hides the exact address.
- **Compare**: a sortable table and a price-against-land chart.
- **Add listing**: the bookmarklet and the fallbacks.
- **Laws & taxes**: buying costs, the buying process, rules for rustic land, and taxes as a Spanish resident.
- **Decisions**: every design choice with its reasoning and a lesson.
- **Progress**: build progress and token use.

## Where the data is

```
data/listings/<id>.json        one file per house
data/photos/<id>/view.jpg      the two chosen photos, resized
data/snapshots/<id>/*.html.gz  the page as it was at each import
```

## Checks

```bash
npm run check
```

This runs the type checker, the linter and the tests.

## Stack

Next.js 16, TypeScript, Tailwind v4, shadcn/ui (base-nova on Base UI), next-themes, recharts, Leaflet, cheerio, sharp and Vitest. It is the same stack as skattochsont.
