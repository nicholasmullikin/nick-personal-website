const assert = require("node:assert/strict")
const test = require("node:test")
const { readFileSync } = require("node:fs")
const ts = require("typescript")
const { median } = require("./performance-summary.cjs")

// Exercise the handler on Node 20 too. Never use credentials or the live store.
function compile(fileName, put) {
  const config = ts.getParsedCommandLineOfConfigFile(
    require.resolve("../api/tsconfig.json"),
    {},
    ts.sys,
  )
  const { outputText } = ts.transpileModule(readFileSync(fileName, "utf8"), {
    fileName,
    compilerOptions: config.options,
  })
  const api = {}
  new Function("exports", "require", outputText)(api, name => {
    if (name === "./_benchmark") return schema
    assert.equal(name, "@vercel/blob")
    return { put }
  })
  return api
}
const schema = compile(require.resolve("../api/_benchmark.ts"))
const handler = put =>
  compile(require.resolve("../api/performance.ts"), put).POST
const browser = {
  responseMs: 130,
  paintMs: null,
  durationMs: 10004,
  dpr: 2,
  p50Ms: 16,
  p90Ms: 17,
  p95Ms: 19,
  p99Ms: 38,
  maxMs: 120,
  stalls: 2,
}
const earth = Object.fromEntries(
  Object.keys(schema.earthLimits).map(key => [key, 1]),
)

const data = {
  surface: "viewer",
  compact: true,
  mode: "restart",
  family: "Firefox",
  browser,
  earth,
}
function request(report = data, headers = {}) {
  const body = JSON.stringify(report)
  return new Request("https://example.com/api/performance/", {
    method: "POST",
    body,
    headers: {
      origin: "https://example.com",
      "sec-fetch-site": "same-origin",
      "content-type": "application/json",
      "x-performance-opt-in": "1",
      "content-length": String(Buffer.byteLength(body)),
      ...headers,
    },
  })
}

test("reports need a same-origin opt-in and only bounded measurements", async () => {
  const writes = []
  const post = handler((...args) => writes.push(args))
  for (const headers of [
    { origin: "https://elsewhere.example" },
    { "sec-fetch-site": "cross-site" },
    { "x-performance-opt-in": "0" },
    { "content-length": "2049" },
    { "content-type": "text/plain" },
  ]) {
    assert.ok((await post(request(data, headers))).status >= 400)
  }
  for (const invalid of [
    { url: "private" },
    { family: "Firefox 150 on Ubuntu" },
    { mode: "flight", earth: null },
    { mode: "flight", surface: "background" },
    { mode: "record" },
    { earth: { ...earth, webgl: 0 } },
    { earth: { ...earth, gpuTimer: 0.3 } },
    { earth: { ...earth, parallelCompile: 2 } },
    { earth: { ...earth, scale80Ms: -1 } },
    { surface: "unknown" },
    { browser: { ...browser, paintMs: -1 } },
    { browser: { ...browser, durationMs: 1 } },
    { browser: { ...browser, url: "private" } },
    { earth: { ...earth, shaderMs: "secret" } },
    { earth: { ...earth, width: 1e10 } },
    { earth: { ...earth, position: 1234 } },
    { browser: { ...browser, stalls: 3.5 } },
    { browser: { ...browser, p95Ms: 10001 } },
    { compact: 1 },
    { browser: { ...browser, responseMs: "30" } },
  ]) {
    assert.equal((await post(request({ ...data, ...invalid }))).status, 400)
  }
  assert.equal(writes.length, 0)
  assert.equal((await post(request())).status, 204)
  assert.equal(writes.length, 1)
  const [[path, body, config]] = writes
  assert.match(path, /^performance\/v3\//)
  assert.deepEqual(JSON.parse(body), data)
  assert.deepEqual(config, {
    access: "private",
    ttlDays: 30,
    addRandomSuffix: true,
  })
  assert.equal(
    (
      await post(
        request({ ...data, surface: "page", mode: "manual", earth: null }),
      )
    ).status,
    204,
  )
  const offline = handler(() => {
    throw new Error("store unavailable")
  })
  assert.equal((await offline(request())).status, 503)
})
test("open v2 tabs retain their original upload contract", async () => {
  const writes = []
  const post = handler(path => writes.push(path))
  const legacy = {
    surface: "viewer",
    compact: false,
    restart: true,
    browser: { ...browser },
    earth: null,
  }
  delete legacy.browser.dpr
  assert.equal((await post(request(legacy))).status, 204)
  assert.deepEqual(writes, ["performance/v2/sample.json"])
  assert.equal((await post(request({ ...legacy, earth }))).status, 400)
  assert.equal(
    (await post(request({ ...legacy, family: "Firefox" }))).status,
    400,
  )
})
test("summary omits unavailable timings and includes zeroes", () => {
  assert.equal(median([browser], "paintMs"), "—")
  assert.equal(median([browser, { paintMs: 2 }, { paintMs: 0 }], "paintMs"), 1)
  assert.equal(median([browser], "stalls"), 2)
})
