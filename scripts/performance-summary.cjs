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

function groupLabel(row) {
  const kind =
    row.mode ?? (!row.browser ? "legacy" : row.restart ? "restart" : "manual")
  return [
    row.surface,
    row.compact ? "compact" : "wide",
    kind,
    row.family,
    row.os,
    row.os && (row.gpuModel ?? "GPU unavailable"),
  ]
    .filter(Boolean)
    .join(" / ")
}

async function main() {
  const groups = new Map()
  let cursor
  do {
    const page = await list({ prefix: "performance/", limit: 1000, cursor })
    cursor = page.cursor
    for (let i = 0; i < page.blobs.length; i += 8) {
      await Promise.all(
        page.blobs.slice(i, i + 8).map(async ({ pathname }) => {
          const result = await get(pathname, { access: "private" })
          if (!result) return // The report may have expired since listing.
          const row = await new Response(result.stream).json()
          const key = groupLabel(row)
          if (!groups.has(key)) groups.set(key, [])
          groups
            .get(key)
            .push(row.browser ? { ...row.browser, ...row.earth } : row)
        }),
      )
    }
  } while (cursor)
  if (!groups.size) return console.log("No performance reports yet.")
  console.log("Median per report over the retained sample")
  for (const [key, rows] of groups) {
    console.log(key, "·", rows.length, "reports")
    const fields = new Set(rows.flatMap(row => Object.keys(row)))
    fields.delete("surface")
    fields.delete("compact")
    console.table(
      [...fields].sort().map(field => ({
        metric: field,
        samples: rows.filter(row => Number.isFinite(row[field])).length,
        median: median(rows, field),
      })),
    )
  }
}

if (require.main === module)
  main().catch(error => {
    console.error("Could not read private performance reports.", error.name)
    process.exitCode = 1
  })
module.exports = { median, groupLabel }
