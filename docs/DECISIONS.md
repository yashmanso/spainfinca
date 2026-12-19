# Decision log

Every consequential choice in this project. Each entry has the options, the choice, the reason, and a lesson you can reuse elsewhere. The Decisions tab in the app shows this file.

## D001 - Technology stack (2026-12-15)
- Asked: Use the same shadcn, Tailwind and Node.js choices as skattochsont.
- Options: Copy skattochsont's stack exactly, or start from a fresh template with the latest versions.
- Chosen: Copy exactly. Next.js 16 (App Router), TypeScript, Tailwind v4, shadcn/ui in the base-nova style on Base UI, next-themes, recharts, lucide icons and Vitest. The ui/ components, globals.css and the progress components were copied file for file.
- Why: Same look, same commands and same habits across your projects. Copying files instead of regenerating them guarantees identical components.
- Lesson: When you keep several small projects, consistency beats novelty. Every project you open then works the same way, and fixes in one can be copied to the others.

## D002 - Getting idealista pages into the app (2026-12-15)
- Asked: Paste a link and have the app read the listing.
- Options: A bookmarklet that sends the page from your browser. Pasting the page text by hand. A headless browser on the server.
- Chosen: Bookmarklet, with link-fetch and paste as fallbacks.
- Why: A test request to idealista from a server got "403 Forbidden" from its anti-bot system, and its terms forbid scraping. A bookmarklet runs in your own browser, on a page you opened yourself, so it reads exactly what you see. It sends the page as an ordinary form submission, because sites restrict which servers a page may contact in the background but rarely block normal form posts.
- Trade-off: You click a bookmark instead of pasting a link. Smaller agency sites can still be fetched from a pasted link.
- Lesson: Before building on a website's data, test whether the site lets a program read it. Many large portals do not, and the workaround shapes the whole design.

## D003 - Saving to GitHub (2026-12-15)
- Asked: All information must be saved on GitHub, and you want to be able to remove things.
- Options: Commit and push automatically after each change. A "Save to GitHub" button. Commit by hand.
- Chosen: A "Save to GitHub" button in the header, plus a Delete button on every listing.
- Why: You decide when a batch of changes becomes one commit, so the history stays readable ("Listings: add 2, update 1"). The button shows how many listings have unsaved changes. It commits only data/listings, data/photos and data/snapshots, so app code is never committed by accident. If GitHub has newer commits (for example app updates), it rebases your data on top and pushes again.
- Lesson: Store user data as plain files in git (one file per item) when there is one user. You get backup, full history and undo for free, with no database to run.

## D004 - Language (2026-12-15)
- Asked: Which languages the interface uses.
- Options: English only. English and Swedish. English and Spanish.
- Chosen: English only. Spanish legal terms (ITP, IBI, plusvalía) stay in Spanish with an English explanation.
- Why: Cheapest to build and maintain. You will meet the Spanish terms at the notary and the bank, so learning them as they are is useful.
- Lesson: Every extra language doubles the text to maintain. Add one only when a real reader needs it.

## D005 - Laws and taxes scope (2026-12-15)
- Asked: Your buying situation, and what kind of property you mostly look at.
- Options: Non-resident holiday home, moving to Spain, or both. Rural finca, village house, villa or apartment.
- Chosen: Moving to Spain (becoming a Spanish tax resident), with most depth on rural fincas and village houses.
- Why: Resident and non-resident tax rules differ a lot (income tax on worldwide income, wealth tax, the imputed income tax on second homes). Rustic land has strict building and legalisation rules that matter more than anything else when buying a finca.
- Lesson: Narrowing the scope of a reference guide makes it more accurate. A guide that tries to cover every case usually becomes vague about all of them.

## D006 - One branch (2026-12-15)
- Asked: One main branch is fine.
- Chosen: Every change is committed and pushed directly to main. No feature branches or pull requests.
- Why: One person works on the project, so branches add steps without adding safety. git history still allows undoing any commit.
- Lesson: Branches and pull requests are for review between people. Alone, a clean main branch with small commits is enough.

## D007 - Photos (2026-12-15)
- Asked: Whether to copy photos into the repository or only link to them.
- Options: Download copies. Keep links only.
- Chosen: Download the two chosen photos, resized to 1280 px wide JPEG (about 150 to 300 KB each).
- Why: Listings disappear when a house is sold, and their photos go with them. Over two years of searching, a house you want to remember may be gone from the site. Two photos per house keep the repository small (about 50 MB for 100 houses).
- Lesson: Anything you do not own can vanish. Keep a copy of what you need to remember, but only what you need.

## D008 - Distances to shops and schools (2026-12-15)
- Asked: Straight-line distance only, or also driving time.
- Chosen: Straight-line km plus driving minutes, from free OpenStreetMap services (Overpass for places, OSRM for routing). No API key and no cost.
- Why: In the Alpujarra or the Axarquía, 5 km in a straight line can be 20 minutes of mountain road. Driving time is what you will live with. International schools are found by name (International, British, American, Deutsche, Lycée, Scandinavian, ...) within 70 km.
- Trade-off: OpenStreetMap can miss small shops or new schools. When the listing hides its exact position, distances are measured from the approximate point and carry a few km of error. The app says so on the page.
- Lesson: Free open data is usually good enough for comparing options. Verify only the shortlist with local knowledge.

## D009 - Map (2026-12-15)
- Chosen: Leaflet with two base layers that need no key. A street map from OpenStreetMap (inverted with a CSS filter in dark mode) and satellite imagery from Esri World Imagery. Listings with a hidden address are drawn as a dashed circle, and town-only positions as a larger circle.
- Why: Free, no API key, no billing account. Google Maps needs a key and a credit card. CARTO's dark tiles were the first choice, but a test showed they now answer "API key required". The satellite layer matters for fincas, because it shows trees, terraces, access tracks and neighbours that photos leave out. Drawing uncertainty as an area instead of a pin stops you from trusting a position that is only a guess.
- Lesson: Show uncertainty in the visual itself. A precise-looking pin on an approximate location misleads more than no pin at all.

## D010 - Review before saving, and keep the raw page (2026-12-15)
- Chosen: Every import opens an editable review form before anything is saved. The raw page is stored compressed in data/snapshots.
- Why: The idealista parser was written without access to a real idealista page (the server is blocked, see D002). It follows idealista's known layout and falls back on structured data and text patterns, but some fields may be missed. The review form lets you correct them, and the saved pages let the parser be improved later and run again over every house.
- Lesson: When an input is unreliable, put a human check between parsing and saving, and keep the original input so you can reprocess it.

## D011 - Port and running locally (2026-12-15)
- Asked: Always run the server locally on port 9999.
- Chosen: npm run serve builds and starts the production server on http://localhost:9999. npm run update pulls, installs, builds and restarts in one command.
- Why: The production build is faster and matches what is tested. Port 9999 keeps it apart from skattochsont on 7777, so both can run at once.
- Lesson: Give each local project its own fixed port, and keep a list of which port belongs to which project.

## D012 - How the laws and taxes guide is built (2026-12-15)
- Asked: A tab that clearly explains the laws, regulations and taxes, preferably in a graphical way.
- Options: Long text pages. Structured data with visuals (calculator, timeline, traffic lights, calendar).
- Chosen: Structured data in src/data/guide.ts shown as six visual tabs. Every figure carries a status (Checked, Confirm, Typical), its sources and the date it was checked, the same rule skattochsont uses for tax numbers.
- Why: A calculator answers "how much cash do I need" directly. A traffic-light list tells you what kills a finca purchase and what is only a nuisance. Status labels show where the research is solid and where you must ask a professional.
- Trade-off: Laws change. Each item has a date, so stale items are easy to spot and update. Research used about 10 web searches, mostly official sources (BOE, BOJA, Agencia Tributaria, Junta de Andalucía) and established law and tax firms.
- Lesson: When you summarise rules for yourself, record where each fact came from and how sure you are. In two years you will not remember which facts were solid.

## D013 - Corrections found during research (2026-12-15)
- Asked: Nothing. These are corrections to my own starting assumptions, recorded so you can see how research changed the content.
- Chosen: The guide states that the 1976 Sweden–Spain tax treaty applies. I had first assumed Sweden ended it, but that happened with Portugal and Greece, and Spain's tax agency still applies the Swedish treaty to pensions. The 6-year limit for illegal works on rustic land is marked Confirm, because I could not read the exact article of LISTA.
- Why: Showing what was checked and what was corrected makes the guide more trustworthy than presenting everything with equal confidence.
- Lesson: Write down your assumptions before researching, then check each one. The ones you are most sure of are the ones you forget to check.

## D014 - The online copy on Vercel is read-only (2026-12-15)
- Asked: The bookmarklet failed with HTTP error 500 on spainfinca.vercel.app. You chose how the app should run.
- Options: Local only. Make Vercel work fully (save through the GitHub API, behind a login). Local for adding and editing, Vercel read-only for browsing.
- Chosen: Local + Vercel read-only. On Vercel (VERCEL=1) every write is refused with a clear message, the editing buttons are hidden, and the header says "Read-only online copy". An old bookmark that points at Vercel lands on a page that explains the fix and offers a new bookmark that always sends to http://localhost:9999.
- Why: The 500 came from Vercel's read-only file system. The app saves each import as a file, which Vercel does not allow, and Save to GitHub needs git and a project folder that Vercel does not have. A read-only copy is safe on a public address, since nobody who finds the URL can change your data. It still lets you browse houses, the map and the guides from your phone. Vercel rebuilds it after each Save to GitHub.
- Trade-off: You add houses only on your computer. The listing files and photos are shipped with the online copy through outputFileTracingIncludes in next.config.ts, because the app finds them by reading a folder at run time, which Next.js cannot see when it packs the app.
- Lesson: Hosting platforms like Vercel run code on throwaway, read-only machines. An app that saves to its own disk works on your laptop and breaks there. Decide early where data lives (files, a database, an API), because that decides where the app can run.

## D015 - Save to GitHub failed with "RPC failed; HTTP 400" (2026-12-15)
- Asked: Save to GitHub showed "git push error: RPC failed; HTTP 400 curl 22 ... unexpected disconnect while reading sideband packet".
- Options: Ask you to change your global git settings. Make the app's own push robust.
- Chosen: The app pushes with a 500 MB upload buffer set only for that command, retries once over HTTP/1.1 if the upload still fails, and rebases on top when GitHub has newer commits. A failed save now shows the full git message in a panel. npm run update now pulls with rebase, so listing commits that are not on GitHub yet are kept.
- Why: The commit itself succeeded. Only the upload failed. The first house brought photos and a page snapshot, which made the upload larger than git's 1 MB default buffer. Above that, git switches to a chunked upload that GitHub sometimes answers with HTTP 400. Setting the buffer per command fixes it without touching settings that other projects on your computer rely on.
- Trade-off: My earlier tests only pushed small code changes, which is why this was missed. The new error sorting is tested with the exact message from your screenshot, but the real large upload can only be confirmed on your computer.
- Lesson: Test the path real data takes, not only a small sample. Here the first real upload with photos was larger than anything I had tested.

## D016 - Update button, price per m², and the empty Nearby lists (2026-12-15)
- Asked: Show price per m² (idealista states it). Shops and schools must exist near the houses, but none were found. Add an Update button on each listing that fetches changes or fills missing information.
- Options: For updating idealista listings, download the live page from the app, or re-read the saved copy of the page and use the bookmark for live changes.
- Chosen: An Update button on every listing and Update all on the map page. For idealista they re-read the newest saved copy with the current parser and fill or correct fields. They never contact idealista. For other sites they download the live page first. A link next to the result opens the listing so the bookmark can bring in the latest price. The parser now reads idealista's own €/m², the district, the province, the town (from the title when the address is hidden) and the property type, checked against your 6 real pages and locked in with a test. €/m² of land is shown next to €/m² built. Nearby lookups that failed are retried automatically, and the map page offers to look up all missing ones.
- Why: Idealista's terms forbid automated downloads (D002), and an attempt during testing was rightly blocked, so the app keeps to pages you open yourself. Saving the raw page at import (D010) now pays off, since every improvement to the parser reaches old listings without visiting the site again. The Nearby lists were empty because the lookups failed. The main map server was busy, and the backup mirrors were broken (they answered "OK" with an error page saying their database was missing). The query was also too slow. Filtering school names on the server took about 70 seconds and timed out, while fetching all schools in a box and matching the names in the app takes about 13 seconds and finds more international schools.
- Trade-off: Update cannot see a new price on idealista by itself. That still needs the bookmark, one click per listing.
- Lesson: Free public services fail in more ways than a status code shows. Check the content of every answer, keep a list of fallbacks, and make the question cheap enough that a busy server still answers it.

## D017 - Decisions and Progress stay off the online copy (2026-12-15)
- Asked: Decisions and progress should not be part of the Vercel deployment.
- Chosen: On Vercel the two tabs are hidden, their pages and /api/progress answer "not found", and the decision log and progress log are excluded from the files Vercel ships. On your computer both stay as they are.
- Why: They document how the app was built, which only matters to you while developing. The online copy is for browsing houses, so it shows only the map, compare, listings and the laws guide.
- Lesson: Separate what users of a tool need from what its builder needs. Build notes are useful, but they belong next to the code, not in the product.

## D018 - Show the running version (2026-12-15)
- Asked: Save to GitHub failed again with "RPC failed; HTTP 400" after the fix in D015.
- Chosen: The header shows the running version (the short commit code, such as v 04a0409). npm run update prints the version it starts, and it also sends saved houses that never reached GitHub, with the large upload buffer.
- Why: The error in the screenshot came from the old code. It read "git push" in the button, while the fixed code pushes with "git -c http.postBuffer=..." and shows failures in a separate panel. The fix was on GitHub but had not reached your computer, most likely because the old update script stopped when your computer had houses that were not on GitHub yet, which was the very case D015 fixed.
- Lesson: When a fix "does not work", first check that the fixed version is the one running. A visible version number turns a long guessing game into one glance.

## D019 - When the online copy shows new houses (2026-12-15)
- Asked: Vercel showed 8 houses while the computer had 12.
- Chosen: No change in how data travels. The online map page now says when the copy was built, and the version label uses the commit Vercel reports.
- Why: GitHub had all 12 houses and Vercel's build reports on GitHub showed every push built successfully. The newest one finished about 50 seconds after the save. A check of the online copy right after showed all 12. The gap is the build time, and an open browser tab also keeps the old list until it is reloaded.
- Lesson: When two copies disagree, check each step of the path in order (computer, GitHub, build, live site) before changing code. Here every step worked, and the cause was timing.

## D020 - Price changes and area prices (2026-12-15)
- Asked: A way to know how the price of the same house changes, and what houses in the area cost. Options A, B1 and B2 were chosen after a proposal.
- Options: A (price history of your houses), B1 (compare with your own houses), B2 (area snapshots from idealista search pages), B3 (official sale prices).
- Chosen: A, B1 and B2, shown in a new Prices tab and a Price card on every listing. A reads idealista's own "previous price and drop" next to a cut (found on one of your real pages, 399,000 € was 410,000 €), so cuts made before you saved a house count too. B1 compares each house's €/m² built and land with the median of your other houses in the same town, district and province. B2 turns an idealista search results page sent with the bookmark into a dated market snapshot, and pages 2 and 3 of the same search on the same day are combined.
- Why: All three use pages you open yourself, which keeps to idealista's terms (D002). The median is used instead of the average because one luxury villa would otherwise distort the typical price of an area.
- Trade-off: These are asking prices, not sale prices. The search page reader was built from idealista's known layout and a synthetic page. Its raw pages are saved, so it can be corrected once a real search page has been sent.
- Lesson: Compare like with like. A median of a few similar houses tells you more than a national average of everything.

## D021 - Checking all houses for new prices (2026-12-15)
- Asked: One button to update all listings at once instead of one page at a time.
- Options: Let the app download every idealista page (forbidden by idealista's terms, and blocked during testing). Re-read saved pages only (fast, but blind to new prices). A guided walk through all houses in one tab.
- Chosen: "Check all on idealista". The app opens your houses one after another in the same tab, oldest checked first. On each, one bookmark click saves the update without the review form and opens the next house. A summary lists what changed. "Re-read saved pages" stays as a second, faster button.
- Why: This is as close to automatic as the site's terms allow. You still open each page yourself, but the clicking, saving and navigating are done for you.
- Trade-off: About 10 seconds and one click per house. The bookmark must be dragged again once, because the new version knows the check mode.
- Lesson: When full automation is not allowed, remove every step except the one that must stay human.

## D022 - Official sale prices (B3) are not automated (2026-12-15)
- Asked: Is there no way to automate B3?
- Chosen: Not automated. The Notaries' portal (penotariado.com) has the right data (real sale prices per m² by town and postal code since 2007), but it offers no download, no API and no reuse licence, and it showed only a maintenance page during the check.
- Why: Automating it would mean copying the private requests behind its map, which is fragile and not something the site permits. Official open data that may be downloaded (the Ministry's valuation statistics) covers only towns above 25,000 people, which leaves out the villages you look at.
- Lesson: Check the licence before building on someone else's data. "Publicly visible" and "free to reuse" are different things.

## D023 - Farsi version under /fa (2026-12-15)
- Asked: A Farsi version, reached by adding /fa to the address instead of a language button. Recommended scope (interface and the Laws & taxes guide, usual digits, normal calendar) after a mock-up.
- Options: A language button, or an address prefix. Scope: interface only, interface and guide, or everything.
- Chosen: Every page also exists under /fa (spainfinca.vercel.app/fa, /fa/prices, /fa/guide, /fa/listing/...). A small proxy (src/proxy.ts) serves /fa addresses from the normal pages and tells the layout to switch to Farsi, right to left, with the Vazirmatn font bundled in the project. Links on Farsi pages keep /fa. Translated are the screens of the online copy (map, compare, prices, listing pages, the Add listing explanation) and the whole guide with all 124 texts. Screens that only exist on your computer (review form, Check all, Save to GitHub messages, Decisions, Progress) stay English. Idealista texts stay as idealista wrote them.
- Why: You read Farsi on the online copy, so that is where translation pays off. An address prefix needs no button and can be bookmarked. Usual digits and the normal calendar match idealista, banks and notaries.
- Trade-off: This reverses "English only" (D004). Every new visible text now needs a Farsi version, which adds about 20 to 30% to each change. A test fails if a guide text lacks Persian letters, and CLAUDE.md lists the rule. The Farsi is a machine translation and says so on the guide page.
- Lesson: Translate where the reader actually reads. Translating screens nobody uses in that language only adds maintenance.

## D024 - Pages wider than a phone screen (2026-12-15)
- Asked: The online copy looked wrong on a phone. The page could be scrolled sideways and the left side was cut off.
- Chosen: Every grid starts with one column that may shrink (grid-cols-1, which means minmax(0, 1fr)). The menu wraps onto two lines on a phone, and the read-only label is shorter there. The Laws & taxes tab bar wraps inside its background.
- Why: A shortened title ("…") still reports its full width to the layout. A grid column without a size rule grows to the widest such title, so a long house name made the whole page 554 pixels wide on a 390-pixel phone. A test on a simulated iPhone measured this on the live site and showed every page at 390 after the fix, in English and Farsi.
- Lesson: Test on the screen size people use. A page that looks fine on a laptop can break on a phone because of one long word.

## D025 - No Add listing on the online copy (2026-12-15)
- Asked: Remove the Add listing section from the Vercel version, in English and Farsi.
- Chosen: On Vercel the Add listing tab and buttons are gone, /import and /fa/import answer "not found", and an old bookmark pointing at Vercel opens the map. On your computer Add listing stays as it is.
- Why: Adding houses only works on your computer, so the tab was a dead end online.
- Lesson: Show people only the doors that open. A visible feature that cannot work where you are reads as a fault.

## D026 - Save to GitHub failed on a missing folder (2026-12-15)
- Asked: Save to GitHub showed "fatal: pathspec 'data/market' did not match any files".
- Chosen: Save to GitHub now names only data folders that exist on disk or that git still tracks, and an empty data/market folder (with a .gitkeep file) is part of the project.
- Why: The Prices update (D020) added data/market for area snapshots. On a computer without any area snapshot that folder does not exist, and git refuses to add a path that matches nothing, so the whole save stopped before committing. My earlier tests ran on a machine where the folder already existed from testing area snapshots. A new test reproduces the error in a fresh repository.
- Lesson: Test the empty case. A new feature often works with its data present and fails on the first run, before any data exists.

## D027 - A better Compare page, clearer verdicts and nearby places on every card (2026-12-19)
- Asked: Show ordinary schools and kindergartens too, not only international schools, and update all saved houses now. Make the price-against-land chart useful. Show your verdict (interested, want to visit, ...) more clearly than stars and a small dot.
- Options: For the chart, keep the scatter and only fix its scale, or rethink the page around the decisions you make (which house is good value, which is closest to a school).
- Chosen: The Compare page now has one filter row for all its parts, a value map (price against land, land on a log scale, price axis starting near the cheapest house, thin median lines that split it into four areas, equal dots, town names on your shortlisted houses, click a dot to open the house), a ranking chart (pick a measure, each house becomes one bar, best first, with a median line), and a Verdict column with the verdict written on its colour. Every house card shows the nearest supermarket, kindergarten, school and international school with driving minutes. Nursery places tagged childcare in OpenStreetMap now count as kindergartens. All 25 saved houses were re-read and their nearby places looked up again.
- Why: Land in your houses spans 300 m² to 8.9 ha, almost 300 times. On a straight scale one large finca squeezed the other 24 into a corner, and prices span only 270k to 499k, so starting the axis at zero wasted the height. Bars on a shared baseline compare far more exactly than dots in a scatter. Verdict colours were checked with the data visualisation skill's validator. The old amber and green were almost the same for red-green colour-blind readers (difference 5.7, minimum 8). The new set uses neutral grey for "new" (22 of 25 houses are undecided) and three tested colours for interested, want to visit and favourite, so your shortlist stands out everywhere. A scatter can carry at most three colours safely, which matches those three.
- Trade-off: The verdict colours change everywhere (map, cards, list). Undecided houses are now grey instead of blue. Distances in rankings use driving minutes only, so a house whose route could not be computed goes last instead of being estimated.
- Lesson: Let the spread of your data choose the scale. When one value is a hundred times bigger than the rest, a log scale shows all of them, and a ranked bar often answers the question better than a scatter.

## D028 - Due diligence, true cost, travel, visits, land and climate, one-page PDF (2026-12-19)
- Asked: A due-diligence checklist (on every house, with status, note and date, including "Living there"), and suggestions 3, 4, 7, 9 and 10: true cost, travel to chosen places, a visit planner, sun, slope and climate, and a one-page PDF per house.
- Chosen: Every listing page has a Due diligence card (24 checks in 6 groups, statuses To check, OK, Problem, Not relevant, a note and a date, a "how to check" hint, a link to the matching guide tab, and deal-breakers marked), a True cost card (cash at the start and the 10-year total, typical yearly costs from the guide until you enter your own), a Travel, land and climate card, a Visits log, and a Print / PDF page. A Visits tab plans the days. Compare gains 10-year cost, checks, hospital and airport columns, and the ranking gains hospital, airport, beach and 10-year cost.
- Why: Due diligence decides a finca purchase more than its condition does, and over two years you will not remember what was checked. True cost shows the real difference between a cheap house that needs work and a dearer one that does not. Hospital and airport times matter once you live there with children. Slope and facing tell you about winter sun and how much of the land you can use. A one-page print is what you send to your lawyer or partner.
- How: Free services without keys. OpenStreetMap for hospitals and beaches, OSRM for driving times and the shortest round trip, Open-Meteo for elevation and weather. The weather uses Open-Meteo's archived forecasts for 2023 to 2025 (a finer grid than the older archive, which had used up its daily quota on this cloud machine). The airports are listed in data/places.json, where you can add your own places. The PDF uses the browser's Print, then Save as PDF, which works on every device without extra software, and fits one A4 page.
- Trade-off: Weather is model data on a few-kilometre grid, and model sunshine hours run higher than weather-station records, so they compare houses rather than give exact figures. Where idealista hides the address, slope and facing describe the area. Yearly costs are typical until you enter the real IBI receipt. Editing a checklist, costs or a visit no longer moves a house's "last checked" date, which now only means "last compared with idealista".
- Lesson: Write down what you checked and when, not only the result. A checklist with dates turns months of scattered calls and visits into a record you can trust and hand over.
