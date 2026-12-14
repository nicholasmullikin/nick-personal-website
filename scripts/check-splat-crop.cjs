// Run against Gatsby development. Two separated clusters make an empty crop and recovery deterministic.
const assert = require("node:assert/strict")
const sharp = require("node:module").createRequire(
  require.resolve("gatsby-plugin-sharp"),
)("sharp")
const { chromium } = require("playwright")

async function main() {
  const scene = Buffer.alloc(200 * 32)
  for (let i = 0; i < 200; i++) {
    const sign = i < 100 ? -1 : 1
    const offset = i * 32
    for (let axis = 0; axis < 3; axis++) {
      scene.writeFloatLE(sign * (axis + 1), offset + axis * 4)
      scene.writeFloatLE(0.18, offset + 12 + axis * 4)
    }
    scene.set([255, 255, 255, 255, 255, 128, 128, 128], offset + 24)
  }
  const browser = await chromium.launch({
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  })
  try {
    const page = await browser.newPage()
    await page.emulateMedia({ reducedMotion: "reduce" })
    const errors = []
    page.on("pageerror", error => errors.push(error.message))
    page.on("console", msg => {
      if (/Shader Error|VALIDATE_STATUS/.test(msg.text()))
        errors.push(msg.text())
    })
    let workers = 0
    page.on("worker", () => workers++)
    await page.route("**/__local/scene-full.splat", route =>
      route.fulfill({ body: scene }),
    )
    await page.goto(
      new URL(
        "/splat-crop/",
        process.env.EARTH_PREVIEW_URL || "http://127.0.0.1:8011",
      ).href,
    )
    const count = n =>
      page.getByText(n + " splats visible", { exact: true }).waitFor()
    const range = (label, key) =>
      page.getByRole("slider", { name: label, exact: true }).press(key)
    await count(200)
    await page.waitForFunction(
      () => document.querySelector("canvas")?.width > 0,
    )
    const deadline = Date.now() + 10000
    while (!workers && Date.now() < deadline) await page.waitForTimeout(100)
    assert.ok(workers)
    const initialWorkers = workers
    const whitePixels = async () => {
      const png = await page.locator("canvas").first().screenshot()
      const { data, info } = await sharp(png)
        .removeAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true })
      let white = 0
      for (let y = 8; y < info.height - 8; y++) {
        for (let x = 8; x < info.width - 8; x++) {
          const i = (y * info.width + x) * info.channels
          if (
            Math.min(data[i], data[i + 1], data[i + 2]) > 220 &&
            Math.max(data[i], data[i + 1], data[i + 2]) -
              Math.min(data[i], data[i + 1], data[i + 2]) <
              5
          )
            white++
        }
      }
      return white
    }
    await range("x min", "End")
    await count(100)
    await page.waitForTimeout(400)
    assert.ok(
      (await whitePixels()) > 0,
      "selected white splats should be drawn",
    )
    await range("y max", "Home")
    await count(0)
    assert.ok(await page.getByRole("button", { name: "Copy" }).isDisabled())
    assert.equal(
      await whitePixels(),
      0,
      "empty crop should clear all white splats",
    )
    await page
      .getByRole("button", { name: "Reset", exact: true })
      .last()
      .click()
    await count(200)
    await range("rotate z", "End")
    await page.waitForFunction(() =>
      document.querySelector("pre")?.textContent.includes("--rotate"),
    )
    await count(200)
    await page.waitForTimeout(300)
    // Keep the same JS session. A page reload would hide a loader cache leak.
    for (let visit = 0; visit < 2; visit++) {
      await page.evaluate(() => window.___navigate("/"))
      await page.locator("[data-testid=splat-crop-root]").waitFor({ state: "detached" })
      await page.evaluate(() => window.___navigate("/splat-crop/"))
      await count(200)
      await page.waitForTimeout(500)
      assert.ok(await whitePixels(), "scene did not draw after returning")
      assert.equal(workers, initialWorkers)
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}
main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
