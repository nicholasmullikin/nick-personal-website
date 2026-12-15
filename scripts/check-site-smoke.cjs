const assert = require("node:assert/strict")
const { chromium } = require("playwright")

const { previewURL } = require("./lib/earth-browser.cjs")
const base = new URL(previewURL)

async function checkEarthRetry(context) {
  const page = await context.newPage()
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.clock.install()
  let attempts = 0
  await page.route("**/harp/rendering_globe-atmosphere.html*", route =>
    route.fulfill({
      status: ++attempts === 1 ? 503 : 200,
      contentType: "text/html",
      body:
        attempts === 1
          ? "Unavailable"
          : '<script>parent.postMessage({type:"earth-background-ready"},location.origin);parent.postMessage({type:"earth-navigation-ready"},location.origin)</script>',
    }),
  )
  await page.goto(base.href)
  const open = () => page.getByRole("button", { name: "Explore Earth" }).click()
  await open()
  await page.getByText("Loading Earth…").waitFor()
  await page.waitForSelector("iframe[title='Interactive Earth globe']", {
    state: "attached",
  })
  await page.clock.fastForward(25000)
  await page.getByText("3D Earth is unavailable in this browser.").waitFor()
  await page.getByRole("button", { name: "Back to page" }).click()
  await open()
  await page.getByText(/Drag to rotate/).waitFor()
  assert.equal(attempts, 2)
  await page.close()
}

async function checkSplatNavigation(context) {
  const page = await context.newPage()
  await page.emulateMedia({ reducedMotion: "reduce" })
  const scene = require("node:fs")
    .readFileSync("static/blog/gaussian/scene.splat")
    .subarray(0, 32 * 16)
  let loads = 0,
    workers = 0
  page.on("worker", () => workers++)
  await page.route("**/blog/gaussian/scene.splat", route => {
    loads++
    return route.fulfill({ body: scene })
  })
  const article = "/blog/gaussian-splats/"
  await page.goto(new URL(article, base).href)
  for (let visit = 0; visit < 3; visit++) {
    if (visit) {
      await page.evaluate(() => {
        window.___navigate("/")
      })
      await page.getByTestId("gs-splat").waitFor({ state: "detached" })
      await page.evaluate(path => {
        window.___navigate(path)
      }, article)
    }
    await page.getByTestId("gs-splat").locator("canvas").waitFor()
    if (!visit && !workers) await page.waitForEvent("worker")
    assert.equal(loads, 1)
    assert.equal(workers, 1)
  }
  await page.close()
}

async function checkOfflineTiles(browser) {
  // Exercise the generated worker against another origin without calling a tile provider.
  const server = require("node:http").createServer((_request, response) => {
    response.writeHead(200, { "Access-Control-Allow-Origin": "*" }).end("tile")
  })
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve))
  const page = await browser.newPage()
  try {
    await page.goto(new URL("/manifest.webmanifest", base).href)
    const cached = await page.evaluate(async port => {
      await navigator.serviceWorker.register("/sw.js")
      await navigator.serviceWorker.ready
      if (!navigator.serviceWorker.controller)
        await new Promise(resolve =>
          navigator.serviceWorker.addEventListener(
            "controllerchange",
            resolve,
            { once: true },
          ),
        )
      const tile = `http://127.0.0.1:${port}/12/32/71.webp`
      const local = "/blog/gaussian/clip.webp"
      for (const url of [tile, local]) await (await fetch(url)).arrayBuffer()
      for (let i = 0; i < 50 && !(await caches.match(local)); i++)
        await new Promise(resolve => setTimeout(resolve, 50))
      return [
        Boolean(await caches.match(tile)),
        Boolean(await caches.match(local)),
      ]
    }, server.address().port)
    assert.deepEqual(cached, [false, true])
  } finally {
    await page.close()
    server.close()
  }
}

async function main() {
  const browser = await chromium.launch({
    args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
  })
  try {
    const externalRequests = []
    const context = await browser.newContext({
      javaScriptEnabled: false,
      serviceWorkers: "block",
    })
    const page = await context.newPage()
    const blockExternal = async route => {
      if (new URL(route.request().url()).origin !== base.origin) {
        externalRequests.push(route.request().url())
        return route.abort()
      }
      return route.continue()
    }
    await context.route("**/*", blockExternal)

    await page.goto(new URL("/", base).href)
    async function checkCards(data, category) {
      const slugs = data.result.data.allMarkdownRemark.edges
        .filter(
          ({ node }) => !category || node.frontmatter.category === category,
        )
        .slice(0, 10)
        .map(({ node }) => node.fields.slug)
      assert.ok(slugs.length > 0)
      assert.deepEqual(
        await page
          .locator('main a[href^="/blog/"]')
          .evaluateAll(links => links.map(link => link.getAttribute("href"))),
        slugs,
      )
    }
    const home = await context.request.get(
      new URL("/page-data/index/page-data.json", base).href,
    )
    await checkCards(await home.json())
    const thumbnail = page
      .locator('main a[href^="/blog/"]')
      .last()
      .locator("img[alt]:not([aria-hidden])")
    assert.ok(await thumbnail.count(), "offscreen cards retain a no-JS image")
    const category = await page
      .locator('a[href^="/category/"]')
      .first()
      .getAttribute("href")
    const categoryData = await context.request.get(
      new URL(`/page-data${category}page-data.json`, base).href,
    )
    const data = await categoryData.json()
    await page.goto(new URL(category, base).href)
    await checkCards(data, data.result.pageContext.category)
    for (const pathname of ["/splat-crop/", "/__local/scene-full.splat"]) {
      const response = await context.request.head(new URL(pathname, base).href)
      assert.equal(response.status(), 404, pathname + " must stay local")
    }

    await page.goto(new URL("/blog/maps/", base).href)
    const slots = page.locator("[data-map-viewport]")
    assert.equal(await slots.count(), 4)
    assert.ok(
      await slots.evaluateAll(nodes =>
        nodes.every(node => node.offsetHeight >= 400),
      ),
    )

    const interactiveContext = await browser.newContext({
      serviceWorkers: "block",
    })
    await interactiveContext.route("**/*", blockExternal)
    const themePage = await interactiveContext.newPage()
    await themePage.emulateMedia({ colorScheme: "light" })
    await themePage.goto(new URL("/", base).href)
    assert.equal(
      await themePage.evaluate(() => document.body.dataset.theme),
      "light",
    )
    await themePage.emulateMedia({ colorScheme: "dark" })
    await themePage.waitForFunction(
      () => document.body.dataset.theme === "dark",
    )
    await themePage.evaluate(() => window.__setPreferredTheme("light"))
    await themePage.emulateMedia({ colorScheme: "light" })
    await themePage.emulateMedia({ colorScheme: "dark" })
    await themePage.waitForTimeout(50)
    assert.equal(
      await themePage.evaluate(() => document.body.dataset.theme),
      "light",
      "manual theme choice wins over OS changes",
    )

    const mapPage = await interactiveContext.newPage()
    await mapPage.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return /webgl/i.test(type) ? null : getContext.call(this, type, ...args)
      }
    })
    await mapPage.goto(new URL("/blog/earth/", base).href)
    await mapPage
      .getByTestId("map-graphics-fallback")
      .waitFor({ timeout: 15000 })
    await checkEarthRetry(interactiveContext)
    await checkSplatNavigation(interactiveContext)
    await checkOfflineTiles(browser)
    process.stdout.write(
      `site smoke checks passed (blocked ${externalRequests.length} external requests)\n`,
    )
  } finally {
    await browser.close()
  }
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
