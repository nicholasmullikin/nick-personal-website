// Measure a composited frame, including navigation time, with both map bundles held.
const assert = require("node:assert/strict")
const { createRequire } = require("node:module")
const sharp = createRequire(require.resolve("gatsby-plugin-sharp"))("sharp")
const { chromium } = require("playwright")
const {
  installProbe,
  previewURL,
  reportFailure,
} = require("./lib/earth-browser.cjs")

async function check(browser, path) {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    serviceWorkers: "block",
  })
  try {
    const page = await context.newPage()
    await installProbe(page)
    let release
    const gate = new Promise(resolve => {
      release = resolve
    })
    await page.route(
      /\/(earth-shared|rendering_globe-atmosphere_bundle)\.[a-f0-9]+\.js$/,
      async route => {
        await gate
        await route.continue()
      },
    )
    const session = await context.newCDPSession(page)
    const frames = []
    session.on("Page.screencastFrame", frame => {
      frames.push(frame)
      session
        .send("Page.screencastFrameAck", { sessionId: frame.sessionId })
        .catch(() => {})
    })
    await session.send("Page.startScreencast", {
      format: "png",
      maxWidth: 640,
      maxHeight: 400,
    })
    await page.goto(previewURL + path, { waitUntil: "commit" })
    await page.waitForTimeout(1500)
    await session.send("Page.stopScreencast")
    const origin = await page.evaluate(() => performance.timeOrigin)
    let first
    for (const frame of frames) {
      const { data, info } = await sharp(Buffer.from(frame.data, "base64"))
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true })
      const row = Math.floor(info.height / 2) * info.width
      // Sunrise puts the terminator through the center. Sample the daylight side.
      const east = Math.floor(
        info.width / 2 + Math.min(info.width, info.height) * 0.1,
      )
      const sample = (row + east) * 3
      const edge = (row + 10) * 3
      // Paper above the article mutes the same blue hue. The gutter is black.
      if (
        data[sample + 2] > data[sample] + 12 &&
        data[sample + 1] > data[sample] + 4 &&
        Math.max(...data.subarray(edge, edge + 3)) < 20
      ) {
        first = frame.metadata.timestamp * 1000 - origin
        break
      }
    }
    const viewer = path.endsWith(".html")
      ? page
      : page.frameLocator("iframe[src*='rendering_globe-atmosphere']").first()
    const preview = viewer.locator("#earth-start canvas")
    await preview.waitFor({ state: "visible" })
    const colors = await preview.evaluate(canvas => {
      const { width, height } = canvas
      const pixels = canvas
        .getContext("2d")
        .getImageData(0, 0, width, height).data
      const palette = new Set()
      for (let i = 0; i < pixels.length; i += 16) {
        if (pixels[i + 3])
          palette.add((pixels[i] << 16) | (pixels[i + 1] << 8) | pixels[i + 2])
      }
      return palette.size
    })
    assert.ok(
      colors > 128,
      "sphere already has mapped surface detail with all renderer bundles blocked",
    )
    const host = path.endsWith(".html")
      ? page
      : page.frames().find(f => f.url().includes("rendering_globe-atmosphere"))
    const previewMs = await host.evaluate(
      () =>
        performance.timeOrigin +
        performance.getEntriesByName("earth-opening-sphere")[0].startTime,
    )
    release()
    assert.ok(
      first >= 0 && first <= 500,
      path + " first blue globe in " + first + " ms",
    )
    await viewer.locator("#mapCanvas").waitFor({ state: "visible" })
    await viewer.locator("#earth-start").waitFor({ state: "detached" })
    const live = path.endsWith(".html")
      ? page
      : page.frames().find(f => f.url().includes("rendering_globe-atmosphere"))
    await live.waitForFunction(() => window.probe?.map.frameNumber > 1)
    console.log(
      path,
      Math.round(first) +
        " ms blue, " +
        Math.round(previewMs - origin) +
        " ms textured, live renderer verified",
    )
  } finally {
    await context.close()
  }
}
;(async () => {
  const browser = await chromium.launch({
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  })
  try {
    for (const path of [
      "/harp/rendering_globe-atmosphere.html",
      "/blog/earth/",
      "/blog/fedora-43-fixes/",
    ])
      await check(browser, path)
  } finally {
    await browser.close()
  }
})().catch(reportFailure)
