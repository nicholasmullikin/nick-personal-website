// Hold each stage separately so a fast localhost cannot hide a blocking dependency.
const assert = require("node:assert/strict")
const { chromium } = require("playwright")
const {
  previewURL,
  installProbe,
  browserErrors,
  reportFailure,
} = require("./lib/earth-browser.cjs")

// Run the real preview without Gatsby, as on a slow first visit.
async function checkEarlyPreview(browser) {
  for (const mode of [
    "paused",
    "saveData",
    "lowMemory",
    "slow",
    "reduced",
    "enabled",
    19,
    20,
    21,
  ]) {
    const page = await browser.newPage({
      serviceWorkers: "block",
      reducedMotion: mode === "reduced" ? "reduce" : "no-preference",
    })
    try {
      await page.addInitScript(mode => {
        if (mode === "paused")
          localStorage.setItem("earth-background-motion", "off")
        Object.defineProperties(navigator, {
          hardwareConcurrency: { value: 8 },
          deviceMemory: { value: mode === "lowMemory" ? 4 : 8 },
          connection: {
            value: {
              saveData: mode === "saveData",
              effectiveType: mode === "slow" ? "3g" : "4g",
            },
          },
        })
      }, mode)
      await page.route("**/*", route => {
        const r = route.request()
        return r.resourceType() === "document" ||
          r.url().includes("/opening-preview.js")
          ? route.continue()
          : route.abort()
      })
      const link = typeof mode === "number"
      await page.goto(
        link
          ? new URL(`/blog/earth/?view=0,0,0,${mode},0,0`, previewURL).href
          : previewURL,
      )
      assert.equal(
        await page.evaluate(() => typeof window.drawEarthOpening),
        "function",
      )
      if (link) {
        // The live camera accepts distances from 20 m. Invalid links start the US flight.
        const canvas = page.locator("main canvas[data-earth-opening]")
        await page.waitForTimeout(250)
        const elapsed = await canvas.getAttribute("data-flight-ms")
        assert.notEqual(elapsed, null)
        assert.equal(Number(elapsed) > 0, mode < 20)
        continue
      }
      const painted = await page.evaluate(
        () =>
          document.querySelector("canvas[data-earth-opening]").dataset
            .flightMs !== undefined,
      )
      assert.equal(painted, mode === "enabled", mode)
    } finally {
      await page.close()
    }
  }
}

async function check(browser, backdrop) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    serviceWorkers: "block",
  })
  const errors = browserErrors(page),
    files = []
  const documentGate = Promise.withResolvers()
  const rendererGate = Promise.withResolvers()
  const clientGate = Promise.withResolvers()
  const detailGate = Promise.withResolvers()
  try {
    await installProbe(page)
    // Exercise the automatic path even on small CI runners.
    await page.addInitScript(() => {
      Object.defineProperty(navigator, "hardwareConcurrency", { value: 8 })
      Object.defineProperty(navigator, "deviceMemory", { value: 8 })
    })
    await page.route("**/*", route =>
      new URL(route.request().url()).origin === new URL(previewURL).origin
        ? route.continue()
        : route.abort(),
    )
    page.on("request", r => files.push(new URL(r.url()).pathname))
    await page.route(
      "**/harp/rendering_globe-atmosphere.html*",
      async route => {
        await documentGate.promise
        await route.continue()
      },
    )
    await page.route(
      "**/rendering_globe-atmosphere_bundle.*.js",
      async route => {
        await rendererGate.promise
        await route.continue()
      },
    )
    await page.route("**/earth-{map,detail}.*.js", async route => {
      await detailGate.promise
      await route.continue()
    })
    await page.goto(new URL(backdrop ? "/" : "/blog/earth/", previewURL).href, {
      waitUntil: "domcontentloaded",
    })
    const selector = backdrop ? "[data-earth-background] iframe" : "main iframe"
    const iframe = await page.locator(selector).elementHandle()
    // React replaces the server canvas. Its replacement must retain the image.
    await page.waitForFunction(() => {
      const canvas = document.querySelector("canvas[data-earth-opening]")
      return (
        canvas?.getContext("2d")?.getImageData(112, 112, 1, 1).data[3] === 255
      )
    })
    const opening = page.locator("canvas[data-earth-opening]")
    await page.waitForFunction(
      () =>
        Number(
          document.querySelector("canvas[data-earth-opening]")?.dataset
            .flightMs,
        ) > 800,
    )
    // A late iframe can inherit a preview that already reached its hold point.
    if (!backdrop)
      await page.waitForSelector("canvas[data-earth-opening][data-flight-done]")
    const elapsed = Number(await opening.getAttribute("data-flight-ms"))
    documentGate.resolve()
    const frame = await iframe.contentFrame()
    const preview = frame.locator("#earth-start canvas")
    assert.ok(
      Number(await preview.getAttribute("data-flight-ms")) >= elapsed,
      "the iframe continues the host flight",
    )
    if (backdrop) {
      await page
        .getByRole("button", { name: "Pause Earth background" })
        .evaluate(el => el.click())
      await frame.waitForFunction(
        () => localStorage.getItem("earth-background-motion") === "off",
      )
      await frame.evaluate(
        () =>
          new Promise(resolve =>
            requestAnimationFrame(() => requestAnimationFrame(resolve)),
          ),
      )
      const paused = await preview.getAttribute("data-flight-ms")
      await page.waitForTimeout(250)
      assert.equal(await preview.getAttribute("data-flight-ms"), paused)
      await page
        .getByRole("button", { name: "Animate Earth background" })
        .evaluate(el => el.click())
    }
    await frame.waitForFunction(start => {
      const state = document.querySelector("#earth-start canvas")?.dataset
      return (
        Number(state?.flightMs) > start + 200 || state?.flightDone === "true"
      )
    }, elapsed)
    const surface =
      backdrop &&
      page.waitForRequest("**/resources/earth/background/surface-2k.webp*", {
        timeout: 8000,
      })
    rendererGate.resolve()
    if (backdrop) await surface
    await frame.waitForFunction(
      () =>
        document.querySelector("#mapCanvas")?.width > 0 &&
        !document.querySelector("#earth-start"),
    )
    assert.ok(
      await page.evaluate(
        () => performance.getEntriesByName("earth-opening-sphere").length,
      ),
    )
    const canvas = await frame.locator("#mapCanvas").elementHandle()
    const count = name => files.filter(path => path.includes(name)).length
    let orbitDistance
    if (backdrop) {
      await frame.waitForFunction(() => window.probe?.map?.frameNumber > 0)
      const first = await frame.evaluate(() => {
        const { map } = window.probe
        window.firstContext = map.renderer.getContext()
        return map.targetDistance
      })
      // The 390 × 844 departure is 63,000 km away. A fresh flight would jump back there.
      assert.ok(first < 60000000, "WebGL continues the preview descent")

      assert.equal(count("earth-map."), 0)
      assert.equal(count("earth-detail."), 0)
      assert.equal(count("earth-decoder."), 0)
      assert.equal(count("/surface.webp"), 0)
      assert.equal(count("/surface-2k.webp"), 1)
      await page
        .getByRole("button", { name: "Explore Earth", exact: true })
        .click()
      await page.getByText(/Loading map controls/).waitFor()
      await frame.locator("#mapCanvas").dispatchEvent("wheel", { deltaY: -100 })
      await frame.waitForFunction(
        () => window.probe.map.targetDistance < 18000000,
      )
      orbitDistance = await frame.evaluate(
        () => window.probe.map.targetDistance,
      )
      await page.getByRole("button", { name: "Zoom in", exact: true }).click()
      await frame.waitForFunction(
        before => window.probe.map.targetDistance < before * 0.65,
        orbitDistance,
      )
    }
    detailGate.resolve()
    await frame.waitForFunction(() => {
      const map = window.probe?.map
      const terrain = map?.getDataSourceByName?.("terrain")
      return terrain && map.isDataSourceConnected(terrain)
    })
    assert.equal(count("earth-map."), 1)
    assert.equal(count("earth-detail."), 1)
    const surfaces = files.filter(name =>
      name.startsWith("/harp/resources/earth/background/surface"),
    )
    assert.ok(surfaces.length > 0)
    assert.equal(new Set(surfaces).size, surfaces.length, "reuse loaded tiers")
    assert.ok(await canvas.evaluate(el => el === window.probe.map.canvas))
    if (backdrop) {
      await page.getByText(/Drag to rotate/).waitFor()
      const distance = await frame.evaluate(
        () => window.probe.map.targetDistance,
      )
      assert.ok(
        distance > orbitDistance * 0.4 && distance < orbitDistance * 0.7,
        "the map engine keeps the preview zoom without applying it twice",
      )
      assert.ok(
        await frame.evaluate(
          () => window.firstContext === window.probe.map.renderer.getContext(),
        ),
        "Explore keeps the orbital WebGL context",
      )
      await page.getByRole("button", { name: "Back to page" }).click()
      const card = page.locator('main a[href^="/blog/"]').last()
      const thumbnail = card.locator("img[data-main-image]")
      assert.equal(
        await thumbnail.count(),
        0,
        "offscreen thumbnail is deferred",
      )
      const height = await card.evaluate(el => el.offsetHeight)
      await card.scrollIntoViewIfNeeded()
      await thumbnail.evaluate(el => el.decode())
      assert.equal(await card.evaluate(el => el.offsetHeight), height)

      await page.route("**/harp/rendering_globe-atmosphere.html*", async r => {
        await clientGate.promise
        await r.continue()
      })
      await page.locator('main a[href="/blog/earth/"]').first().click()
      await page.waitForFunction(
        () =>
          Number(
            document.querySelector("main canvas[data-earth-opening]")?.dataset
              .flightMs,
          ) > 100,
      )
      assert.equal(
        files.filter(path => path.endsWith("opening-preview.js")).length,
        1,
        "reuse the preview after client navigation",
      )
      clientGate.resolve()
    }
    assert.deepEqual(errors, [])
    console.log(
      backdrop
        ? "Mobile background upgraded in place"
        : "Full view rendered before detail",
    )
  } finally {
    clientGate.resolve()
    documentGate.resolve()
    rendererGate.resolve()
    detailGate.resolve()
    await page.close()
  }
}
async function main() {
  const browser = await chromium.launch({
    args: ["--enable-unsafe-swiftshader"],
  })
  try {
    await checkEarlyPreview(browser)
    await check(browser, true)
    await check(browser, false)
  } finally {
    await browser.close()
  }
}
main().catch(reportFailure)
