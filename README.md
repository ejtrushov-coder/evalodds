# EvalOdds

Futures prop firm accounts ranked by simulated odds of a first payout.

- `data.json` holds every rule, price, source and logged change. It is the only file an update should touch.
- `lib.js` is the simulator and the plain-English rules.
- `build.mjs` turns the data into the full site in `dist/`.
- `test.mjs` blocks a bad update before it goes live.

Every push to `main` runs the tests, builds the site and publishes it to GitHub Pages.

    node test.mjs && node build.mjs && node test.mjs --site

## Adding affiliate links

Set `affiliate` (and `code`, if there is one) on a plan in `data.json`, and put `[links]` in the commit message. Without that tag the tests refuse any link change.

## Moving to a custom domain

Change `site.url` in `data.json`, then set the domain in the repo under Settings > Pages.

## Look
`src/flow.js` draws the hundred threads, `src/app.js` runs the page, `src/style.css` holds the styles. `src/og.jpg` is the picture shown when the link is shared. The typeface (Red Hat Display) is bundled under the SIL Open Font License.
