const assert = require("node:assert/strict")
const { chromium } = require("playwright")

const { previewURL } = require("./lib/earth-browser.cjs")
const base = new URL(previewURL)

async function main() {
  const browser = await chromium.launch()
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
