const assert = require("node:assert/strict")
const test = require("node:test")
const { readFileSync } = require("node:fs")
const ts = require("typescript")
const { groupLabel, median } = require("./performance-summary.cjs")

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
    if (name === "./_benchmark" || name === "../../api/_benchmark")
      return schema
    assert.equal(name, "@vercel/blob")
    return { put }
  })
  return api
}
const schema = compile(require.resolve("../api/_benchmark.ts"))
const { gpuLabel, osFamily, osLabel } = compile(
  require.resolve("../src/components/performanceReports.ts"),
)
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
test("v4 stores the reviewed device label with the same privacy and size limits", async () => {
  const writes = []
  const post = handler((...args) => writes.push(args))
  const report = {
    ...data,
    os: "Linux",
    gpuModel: "NVIDIA GeForce GTX 980, or similar",
  }
  for (const invalid of [
    { os: "Linux x86_64 Firefox/150.0" },
    { os: "Windows 10\n" },
    { os: undefined },
    { gpuModel: undefined },
    { gpuModel: "" },
    { gpuModel: "A".repeat(121) },
    { gpuModel: "GPU\nidentifying string" },
    { gpuModel: "https://example.com/" },
    { gpuModel: "<script>" },
    { gpuModel: 10 },
    { earth: null },
    { userAgent: "private" },
  ]) {
    assert.equal((await post(request({ ...report, ...invalid }))).status, 400)
  }
  assert.equal(writes.length, 0)
  assert.equal((await post(request(report))).status, 204)
  const [[path, body, config]] = writes
  assert.equal(path, "performance/v4/sample.json")
  assert.deepEqual(JSON.parse(body), report)
  assert.equal(config.access, "private")
  assert.equal(config.ttlDays, 30)
  assert.ok(Buffer.byteLength(body) <= 2048)
  const noGraphics = {
    ...report,
    surface: "page",
    mode: "manual",
    earth: null,
    gpuModel: null,
  }
  assert.equal((await post(request(noGraphics))).status, 204)
  assert.match(
    groupLabel(report),
    /Firefox \/ Linux \/ NVIDIA GeForce GTX 980, or similar$/,
  )
  assert.match(groupLabel(noGraphics), /Linux \/ GPU unavailable$/)
  assert.equal(groupLabel(data), "viewer / compact / restart / Firefox")
})
test("GPU labels retain browser qualifications and omit driver details", () => {
  for (const [renderer, expected] of [
    [
      "ANGLE (NVIDIA Corporation, NVIDIA GeForce RTX 5070 Ti/PCIe/SSE2, OpenGL ES 3.2)",
      "NVIDIA GeForce RTX 5070 Ti",
    ],
    [
      "ANGLE (NVIDIA, Vulkan 1.4.357 (NVIDIA NVIDIA GeForce RTX 5070 Ti (0x00002C05)), NVIDIA)",
      "NVIDIA GeForce RTX 5070 Ti",
    ],
    [
      "ANGLE (NVIDIA, NVIDIA GeForce RTX 4090 (0x00002684) Direct3D11 vs_5_0 ps_5_0, D3D11)",
      "NVIDIA GeForce RTX 4090",
    ],
    [
      "ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Pro, Unspecified Version)",
      "Apple M3 Pro",
    ],
    [
      "ANGLE (Qualcomm, Vulkan 1.3.0 (Adreno (TM) 750 (0x1234)), Qualcomm driver)",
      "Adreno (TM) 750",
    ],
    [
      "NVIDIA GeForce GTX 980, or similar",
      "NVIDIA GeForce GTX 980, or similar",
    ],
    [
      "AMD Radeon RX 7800 XT (radeonsi, LLVM 18.1, DRM 3.54)",
      "AMD Radeon RX 7800 XT",
    ],
    ["llvmpipe (LLVM 16.0, 256 bits)", "Software (llvmpipe)"],
    [
      "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)",
      "Software (SwiftShader)",
    ],
    ["WebKit WebGL", null],
    ["Mozilla", null],
    ["GPU /home/private", null],
    [null, null],
  ]) {
    assert.equal(gpuLabel(renderer), expected)
    assert.equal(
      schema.reportVersion({ ...data, os: "Linux", gpuModel: expected }),
      "v4",
    )
  }
})
test("OS labels use only the platform major and tolerate unavailable hints", async () => {
  for (const [ua, touches, version, label] of [
    ["Windows NT 10.0", 0, "15.0.0", "Windows 11+"],
    ["Windows NT 10.0", 0, "10.0.0", "Windows 10"],
    ["Windows NT 10.0", 0, undefined, "Windows"],
    ["Linux; Android 10; K", 5, "16.2.0", "Android 16"],
    ["X11; CrOS x86_64", 0, "135.0.0", "ChromeOS 135"],
    ["Macintosh; Intel Mac OS X 10_15_7", 0, "15.4.1", "macOS 15"],
    ["Macintosh; Intel Mac OS X 10_15_7", 5, undefined, "iPadOS"],
    ["iPhone; CPU iPhone OS 17_0 like Mac OS X", 5, undefined, "iOS"],
    ["X11; Ubuntu; Linux x86_64", 0, undefined, "Ubuntu"],
    ["X11; Linux x86_64", 0, "6.17.1", "Linux"],
    ["unknown", 0, undefined, "Other"],
  ]) {
    const family = osFamily(ua, touches)
    const userAgentData = {
      async getHighEntropyValues(keys) {
        assert.deepEqual(keys, ["platformVersion"])
        return { platformVersion: version }
      },
    }
    assert.equal(await osLabel(family, { userAgentData }), label)
    assert.equal(
      schema.reportVersion({ ...data, os: label, gpuModel: null }),
      "v4",
    )
  }
  const blocked = {
    getHighEntropyValues: () => Promise.reject(new Error("Denied")),
  }
  assert.equal(await osLabel("Windows", { userAgentData: blocked }), "Windows")
  assert.equal(await osLabel("macOS", {}), "macOS")
})
test("summary omits unavailable timings and includes zeroes", () => {
  assert.equal(median([browser], "paintMs"), "—")
  assert.equal(median([browser, { paintMs: 2 }, { paintMs: 0 }], "paintMs"), 1)
  assert.equal(median([browser], "stalls"), 2)
})
