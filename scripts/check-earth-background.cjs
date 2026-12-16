const assert = require("node:assert/strict")
const fs = require("node:fs/promises")
const { chromium, firefox } = require("playwright")
const base = process.env.EARTH_BACKGROUND_URL || "http://127.0.0.1:8013"
const article = "/blog/fedora-43-fixes/"
const selector = "[data-earth-background]"
async function setup(page, options = {}) {
  await page.addInitScript(options => {
    window.addEventListener("earth-ready", event => {
      window.probe = event.detail
    })
    if (options.saveData)
      Object.defineProperty(navigator, "connection", {
        value: {
          saveData: true,
          addEventListener() {},
          removeEventListener() {},
        },
      })
    if (options.lowMemory)
      Object.defineProperty(navigator, "deviceMemory", { value: 2 })
    if (options.noGL) {
      const get = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return /webgl/.test(type) ? null : get.call(this, type, ...args)
      }
    }
  }, options)
}
async function ready(page) {
  await page.waitForSelector(selector + '[data-earth-state="ready"]', {
    timeout: 60000,
  })
  return (
    await page.locator(selector + " iframe").elementHandle()
  ).contentFrame()
}
const state = frame =>
  frame.evaluate(() => {
    const map = window.probe.map
    return {
      frame: map.frameNumber,
      longitude: map.target.longitude,
      distance: map.targetDistance,
      pixels: map.canvas.width * map.canvas.height,
    }
  })
async function paused(frame, reason) {
  await frame.page().waitForTimeout(300)
  const before = await state(frame)
  await frame.page().waitForTimeout(700)
  assert.deepEqual(await state(frame), before, reason)
  return before
}
async function main() {
  const results = []
  for (const [name, engine, config] of [
    [
      "firefox",
      firefox,
      { firefoxUserPrefs: { "webgl.enable-webgl2": false } },
    ],
    [
      "chromium",
      chromium,
      { args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] },
    ],
  ]) {
    const browser = await engine.launch(config)
    try {
      const page = await browser.newPage({
        viewport: { width: 1440, height: 900 },
        deviceScaleFactor: 2,
      })
      const errors = [],
        requests = []
      page.on("pageerror", e => errors.push(e.message))
      page.on("request", r => requests.push(r.url()))
      await setup(page)
      await page.goto(base + article)
      assert.equal(await page.locator(selector + " img").count(), 0)
      assert.ok(
        !requests.some(url =>
          /resources\/earth\/background\/(flight|poster|pacific).*\.webp/.test(
            url,
          ),
        ),
      )
      const supportsGL = await page.evaluate(() => {
        const context = document.createElement("canvas").getContext("webgl")
        context?.getExtension("WEBGL_lose_context")?.loseContext()
        return !!context
      })
      if (!supportsGL) {
        await page.getByRole("button", { name: "Explore Earth" }).click()
        await page
          .getByText("3D Earth is unavailable in this browser.")
          .waitFor()
        assert.ok(!requests.some(url => url.includes("backdrop=1")))
        results.push({
          browser: name,
          scenario: "WebGL unavailable, background stayed idle",
        })
        continue
      }
      let frame = await ready(page)
      await page.evaluate(() => {
        window.originalBackground = document.querySelector(
          "[data-earth-background] iframe",
        )
      })
      const before = await state(frame)
      await page.waitForTimeout(3000)
      const after = await state(frame)
      assert.ok(
        after.frame > before.frame && after.frame - before.frame <= 48,
        "advances within the 15 fps background budget",
      )
      assert.ok(
        Math.abs(after.longitude + 98.5) < 0.001,
        "flight approaches the United States",
      )
      assert.ok(after.distance < before.distance, "camera descends from orbit")
      await frame.waitForFunction(
        () => window.probe.map.target.longitude > -98.4,
      )
      const rotation = page.getByRole("button", { name: /^Rotate Earth/ })
      await rotation.evaluate(button => button.click())
      await page.waitForTimeout(300)
      const held = await state(frame)
      await page.waitForTimeout(500)
      const running = await state(frame)
      assert.ok(
        running.frame > held.frame &&
          Math.abs(running.longitude - held.longitude) < 0.001,
        "rotation off holds the camera while the scene keeps rendering",
      )
      assert.ok(after.pixels > 0 && after.pixels <= 1101000)
      assert.ok(
        requests.some(url =>
          url.includes("rendering_globe-atmosphere_bundle."),
        ),
        "runs the same renderer as the full-window map",
      )
      assert.equal(
        await page
          .locator(selector)
          .evaluate(e => getComputedStyle(e).pointerEvents),
        "none",
      )
      await page.screenshot({
        path: `/tmp/earth-real-background-${name}-light.png`,
      })
      await page
        .getByRole("button", { name: "Dark theme", exact: true })
        .click()
      await page.screenshot({
        path: `/tmp/earth-real-background-${name}-dark.png`,
      })
      assert.ok(
        Math.abs((await state(frame)).longitude - held.longitude) < 0.001,
        "theme does not reset camera",
      )
      await page.setViewportSize({ width: 1366, height: 768 })
      await page.waitForTimeout(600)
      assert.ok(
        Math.abs((await state(frame)).longitude - held.longitude) < 0.001,
        "resize does not reset camera",
      )
      await frame.evaluate(() =>
        dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })),
      )
      const cached = await paused(
        frame,
        "pagehide pauses before bfcache freeze",
      )
      await frame.evaluate(() =>
        dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true })),
      )
      await page.waitForTimeout(500)
      assert.ok((await state(frame)).frame > cached.frame, "pageshow resumes")
      await page.evaluate(() => {
        window.scrolling = setInterval(
          () => dispatchEvent(new Event("scroll")),
          80,
        )
      })
      await paused(frame, "scroll pauses without resetting")
      await page.evaluate(() => clearInterval(window.scrolling))
      await page.waitForTimeout(500)
      await page
        .getByRole("button", { name: "Pause Earth background", exact: true })
        .click()
      const stopped = await paused(frame, "explicit pause retains view")
      await frame.evaluate(() => {
        dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }))
        dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }))
      })
      await paused(frame, "pageshow respects the user's explicit pause")
      await page
        .getByRole("button", { name: "Animate Earth background", exact: true })
        .click()
      await page.evaluate(() => scrollTo(0, 0))
      await page.waitForTimeout(700)
      assert.ok(
        Math.abs((await state(frame)).longitude - stopped.longitude) < 0.001,
        "resume preserves longitude",
      )
      assert.ok(
        (await state(frame)).frame > stopped.frame,
        "resume continues existing renderer",
      )
      await page.evaluate(() => window.___navigate("/blog/nanlite-fs300b/"))
      await page.waitForURL("**/blog/nanlite-fs300b/")
      await page.waitForTimeout(700)
      assert.equal(
        await page.evaluate(
          () =>
            window.originalBackground ===
            document.querySelector("[data-earth-background] iframe"),
        ),
        true,
        "article navigation retains the iframe itself",
      )
      assert.ok(
        Math.abs((await state(frame)).longitude - stopped.longitude) < 0.001,
        "article navigation keeps camera",
      )
      await page.evaluate(() => {
        Object.defineProperty(document, "hidden", {
          configurable: true,
          value: true,
        })
        document.dispatchEvent(new Event("visibilitychange"))
      })
      await paused(frame, "hidden tab pauses")
      await page.evaluate(() => {
        delete document.hidden
        document.dispatchEvent(new Event("visibilitychange"))
      })
      await page.evaluate(() => {
        const canvas = document.createElement("canvas")
        canvas.id = "busy-article"
        canvas.style.cssText =
          "position:fixed;inset:100px;width:300px;height:300px"
        document.querySelector("main").append(canvas)
      })
      await paused(frame, "visible interactive content pauses")
      await page.evaluate(() =>
        document.getElementById("busy-article").remove(),
      )
      await page.waitForTimeout(500)
      const saved = await state(frame)
      await page.getByRole("link", { name: "Home", exact: true }).click()
      await page.waitForTimeout(300)
      assert.equal(await page.locator(selector).count(), 1)
      assert.equal(frame.isDetached(), false, "home retains the same renderer")
      await page.goBack()
      await page.locator("main > article").waitFor()
      frame = await ready(page)
      assert.ok(
        Math.abs((await state(frame)).longitude - saved.longitude) < 2,
        "home and article share the same camera",
      )
      // Keep the comments iframe out of view while measuring resumed rotation.
      await page.evaluate(() => scrollTo(0, 0))
      await rotation.evaluate(button => button.click())
      await page.waitForSelector(
        'button[aria-pressed="true"]:text("Rotate Earth")',
      )
      await frame.waitForFunction(
        lon => window.probe.map.target.longitude > lon + 0.03,
        saved.longitude,
      )
      await rotation.evaluate(button => button.click())
      await page.reload()
      await ready(page)
      assert.equal(
        await rotation.getAttribute("aria-pressed"),
        "false",
        "rotation choice survives reload",
      )
      assert.deepEqual(errors, [])
      results.push({
        browser: name,
        before,
        after,
        persistence: "passed",
        errors,
      })
      await page.close()
      for (const scenario of [
        "reducedMotion",
        "mobile",
        "saveData",
        "lowMemory",
        "noGL",
      ]) {
        const context = await browser.newContext({
          viewport:
            scenario === "mobile"
              ? { width: 390, height: 844 }
              : { width: 1440, height: 900 },
          reducedMotion:
            scenario === "reducedMotion" ? "reduce" : "no-preference",
        })
        const p = await context.newPage()
        await setup(p, { [scenario]: true })
        await p.goto(base + article)
        if (scenario === "mobile") await ready(p)
        else await p.waitForTimeout(3000)
        assert.equal(await p.locator(selector + " img").count(), 0)
        assert.equal(
          await p.locator(selector).getAttribute("data-earth-state"),
          scenario === "mobile" ? "ready" : "idle",
          name + " " + scenario,
        )
        if (scenario === "noGL") {
          await p.getByRole("button", { name: "Explore Earth" }).click()
          await p
            .getByText("3D Earth is unavailable in this browser.")
            .waitFor()
          assert.ok(
            !(await p.evaluate(() =>
              performance
                .getEntriesByType("resource")
                .some(e => e.name.includes("backdrop=1")),
            )),
          )
        }
        if (scenario !== "mobile")
          assert.equal(
            await p.locator(selector + " iframe").count(),
            0,
            "constrained devices do not load the renderer",
          )
        if (scenario === "mobile")
          await p.screenshot({
            path: `/tmp/earth-real-background-${name}-mobile.png`,
          })
        results.push({ browser: name, scenario, passed: true })
        await context.close()
      }
    } finally {
      await browser.close()
    }
  }
  await fs.writeFile(
    "/tmp/earth-real-background-results.json",
    JSON.stringify(results, null, 2),
  )
  console.log(JSON.stringify(results, null, 2))
}
main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
