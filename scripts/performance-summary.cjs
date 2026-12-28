// Run with "vercel env run -e production -- node scripts/performance-summary.cjs".
const { get, list } = require("@vercel/blob")

function median(rows, key) {
  const values = rows
    .map(row => row[key])
    .filter(Number.isFinite)
    .sort((a, b) => a - b)
  if (!values.length) return "—"
  const middle = Math.floor(values.length / 2)
  return values.length % 2
    ? values[middle]
    : (values[middle - 1] + values[middle]) / 2
}

async function main() {
  const groups = new Map()
  let cursor
  do {
    const page = await list({ prefix: "performance/v1/", limit: 1000, cursor })
    cursor = page.cursor
    for (let i = 0; i < page.blobs.length; i += 8) {
      await Promise.all(
        page.blobs.slice(i, i + 8).map(async ({ pathname }) => {
          const result = await get(pathname, { access: "private" })
          if (!result) return // The report may have expired since listing.
          const row = await new Response(result.stream).json()
          const key = row.surface + (row.compact ? " / compact" : " / wide")
          if (!groups.has(key)) groups.set(key, [])
          groups.get(key).push(row)
        }),
      )
    }
  } while (cursor)
  if (!groups.size) return console.log("No performance reports yet.")
  console.log("Median per report over the retained sample")
  console.table(
    [...groups].map(([view, rows]) => ({
      view,
      reports: rows.length,
      responseMs: median(rows, "responseMs"),
      paintMs: median(rows, "paintMs"),
      p95FrameMs: median(rows, "p95Ms"),
      stalls: median(rows, "stalls"),
    })),
  )
}

if (require.main === module)
  main().catch(error => {
    console.error("Could not read private performance reports.", error.name)
    process.exitCode = 1
  })
module.exports = { median }
