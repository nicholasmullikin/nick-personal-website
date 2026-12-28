# Performance reports

Sharing starts off. Visitors can enable or disable it under **Performance**.
The browser tries once per UTC day after ten seconds in the foreground.
Hiding the tab or withdrawing consent cancels an unfinished sample.

From the linked site checkout, run the following with an authorized Vercel account.

```sh
vercel env run -e production -- node scripts/performance-summary.cjs
```

The command reads every retained report from private Blob storage. It groups
medians by surface and viewport width (compact through 767 CSS pixels).
Response and first contentful paint times are relative to navigation start.
Missing timings are excluded. Each report measures the 95th percentile of
browser animation frame intervals and counts gaps over 50 ms. The browser
can schedule callbacks even when the globe skips drawing a frame.

Reports expire after about 30 days. Each upload with expiry uses two
[Blob advanced operations](https://vercel.com/docs/vercel-blob/usage-and-pricing).
Listing reports also uses quota. The daily limit lives in the browser and
cannot prevent forged submissions. If storage is unavailable the site skips
the report without retrying.

Run `pnpm test:maps` for validation tests. With a local site running, set
`EARTH_PREVIEW_URL` to its origin and run `node scripts/check-performance-consent.cjs`.
The browser check intercepts submissions before they reach storage.
