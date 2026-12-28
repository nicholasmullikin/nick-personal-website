const assert = require("node:assert/strict")
const test = require("node:test")
const { readFileSync } = require("node:fs")
const ts = require("typescript")
const { median } = require("./performance-summary.cjs")

// Exercise the handler on Node 20 too. Never use credentials or the live store.
function handler(put) {
  const fileName = require.resolve("../api/performance.ts")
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
    assert.equal(name, "@vercel/blob")
    return { put }
  })
  return api.POST
}
const data = {
  surface: "viewer",
  compact: true,
  responseMs: 130,
  paintMs: null,
  p95Ms: 19,
  stalls: 2,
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
    { "content-length": "257" },
    { "content-type": "text/plain" },
  ]) {
    assert.ok((await post(request(data, headers))).status >= 400)
  }
  for (const invalid of [
    { url: "private" },
    { surface: "unknown" },
    { paintMs: -1 },
    { stalls: 3.5 },
    { p95Ms: 10001 },
    { compact: 1 },
    { responseMs: "30" },
  ]) {
    assert.equal((await post(request({ ...data, ...invalid }))).status, 400)
  }
  assert.equal(writes.length, 0)
  assert.equal((await post(request())).status, 204)
  assert.equal(writes.length, 1)
  const [[path, body, config]] = writes
  assert.match(path, /^performance\/v1\//)
  assert.deepEqual(JSON.parse(body), data)
  assert.deepEqual(config, {
    access: "private",
    ttlDays: 30,
    addRandomSuffix: true,
  })
  const offline = handler(() => {
    throw new Error("store unavailable")
  })
  assert.equal((await offline(request())).status, 503)
})
test("summary omits unavailable timings and includes zeroes", () => {
  assert.equal(median([data], "paintMs"), "—")
  assert.equal(median([data, { paintMs: 2 }, { paintMs: 0 }], "paintMs"), 1)
  assert.equal(median([data], "stalls"), 2)
})
