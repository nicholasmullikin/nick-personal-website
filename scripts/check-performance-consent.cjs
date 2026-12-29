const assert = require("node:assert/strict")
const { chromium } = require("playwright")
const { previewURL } = require("./lib/earth-browser.cjs")

async function check() {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  })
  try {
    const page = await browser.newPage({
      viewport: { width: 1160, height: 800 },
    })
    const button = name => page.getByRole("button", { name, exact: true })
    const requests = []
    await page.route(/\/api\/performance\/?$/, route => {
      requests.push(route.request())
      return route.fulfill({ status: requests.length === 1 ? 503 : 204 })
    })
    // Old consent and daily limits must have no effect after migration.
    await page.addInitScript(() => {
      localStorage.setItem("performance-reports-v1", "on")
      localStorage.setItem(
        "performance-report-day",
        new Date().toISOString().slice(0, 10),
      )
    })
    await page.goto(
      new URL("/blog/earth/?view=private#secret", previewURL).href,
    )
    await page.waitForTimeout(10600)
    assert.equal(requests.length, 0)
    await button("Benchmark").click()
    await button("Run benchmark").click()
    await button("Benchmark running · Cancel").click()
    await button("Benchmark").click()
    await page.getByRole("radio", { name: /Reload Earth/ }).check()
    await button("Run benchmark").click()
    await button("Share results").waitFor()
    assert.equal(requests.length, 0)
    await button("Share results").click()
    await page.getByRole("alert").waitFor()
    await button("Share results").click()
    await button("Shared").waitFor()
    assert.equal(requests.length, 2)
    const [request] = requests
    const headers = await request.allHeaders()
    assert.equal(headers.referer, undefined)
    assert.equal(headers.cookie, undefined)
    assert.equal(headers["x-performance-opt-in"], "1")
    assert.equal(request.method(), "POST")
    assert.equal(new URL(request.url()).pathname, "/api/performance/")
    const result = request.postDataJSON()
    assert.deepEqual(result, requests[1].postDataJSON())
    assert.doesNotMatch(JSON.stringify(result), /private|secret/)
    assert.equal(result.surface, "viewer")
    assert.equal(result.mode, "restart")
    assert.equal(result.family, "Chromium")
    assert.equal(result.browser.dpr, 1)
    assert.ok(result.browser.p50Ms <= result.browser.p99Ms)
    assert.ok(result.earth.frames > 0 && result.earth.firstGlobeMs !== null)
    assert.ok(result.earth.width > 0 && result.earth.triangles > 0)
    assert.ok(result.earth.minWidth <= result.earth.maxWidth)
    assert.equal(result.earth.webgl, 2)
    await page.getByRole("radio", { name: "Manual" }).check()
    await button("Run again").click()
    await button("Share results").waitFor()
    assert.equal(requests.length, 2)
    await button("Share results").click()
    await button("Shared").waitFor()
    assert.equal(requests[2].postDataJSON().mode, "manual")
    const viewer = page.locator("iframe[data-earth-viewer]")
    await page.getByRole("radio", { name: "Guided flight" }).check()
    await button("Run again").click()
    await button("Benchmark running · Cancel").waitFor()
    assert.equal(await viewer.evaluate(frame => frame.inert), true)
    await button("Benchmark running · Cancel").click()
    assert.equal(await viewer.evaluate(frame => frame.inert), false)
    await button("Benchmark").click()
    await button("Run benchmark").click()
    await button("Share results").waitFor()
    assert.equal(await viewer.evaluate(frame => frame.inert), false)
    assert.equal(requests.length, 3)
    await button("Share results").click()
    await button("Shared").waitFor()
    const flight = requests[3].postDataJSON()
    assert.equal(flight.mode, "flight")
    assert.ok(flight.earth.movingMs > 0)
    assert.ok(
      flight.earth.nativeMs +
        flight.earth.scale80Ms +
        flight.earth.scale65Ms +
        flight.earth.scale50Ms +
        flight.earth.otherScaleMs >
        0,
    )
    assert.doesNotMatch(
      JSON.stringify(flight),
      /private|secret|latitude|longitude|userAgent/,
    )
    console.log(
      "Manual startup, repeat and guided benchmarks, cancellation, private review and explicit sharing passed.",
    )
  } finally {
    await browser.close()
  }
}
check().catch(error => {
  console.error(error)
  process.exitCode = 1
})
