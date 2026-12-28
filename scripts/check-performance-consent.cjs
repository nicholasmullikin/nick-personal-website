const assert = require("node:assert/strict")
const { chromium } = require("playwright")
const { previewURL } = require("./lib/earth-browser.cjs")

async function check() {
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage({
      viewport: { width: 1280, height: 800 },
    })
    await page.emulateMedia({ reducedMotion: "reduce" })
    const requests = []
    await page.route(/\/api\/performance\/?$/, route => {
      requests.push(route.request())
      return route.fulfill({ status: 204 })
    })
    await page.goto(new URL("/?view=private#secret", previewURL).href)
    const open = page.getByRole("button", { name: "Performance", exact: true })
    const checkbox = page.getByRole("checkbox", {
      name: "Share performance reports",
    })
    await open.click()
    assert.equal(await checkbox.isChecked(), false)
    await page.waitForTimeout(10500)
    assert.equal(requests.length, 0)
    await checkbox.check()
    await page.waitForTimeout(400)
    await checkbox.uncheck()
    await page.waitForTimeout(10500)
    assert.equal(requests.length, 0)
    await checkbox.check()
    await page.getByRole("button", { name: "Done" }).click()
    await page.waitForTimeout(11000)
    assert.equal(requests.length, 1)
    const [request] = requests
    assert.equal(new URL(request.url()).pathname, "/api/performance/")
    const headers = await request.allHeaders()
    assert.equal(headers.referer, undefined)
    assert.equal(headers.cookie, undefined)
    assert.equal(headers["x-performance-opt-in"], "1")
    assert.equal(request.method(), "POST")
    const report = request.postDataJSON()
    assert.deepEqual(Object.keys(report).sort(), [
      "compact",
      "p95Ms",
      "paintMs",
      "responseMs",
      "stalls",
      "surface",
    ])
    assert.equal(report.surface, "page")
    assert.ok(report.p95Ms > 0)
    console.log("Report captured locally", report)
    await page.reload()
    await open.click()
    assert.equal(await checkbox.isChecked(), true)
    await page.waitForTimeout(10500)
    assert.equal(requests.length, 1)
    await checkbox.uncheck()
    console.log(
      "Passed default off, cancellation, opt-in, persistence and daily limit",
    )
  } finally {
    await browser.close()
  }
}
check().catch(error => {
  console.error(error)
  process.exitCode = 1
})
