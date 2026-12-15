// Explicit map workflows; never refresh served assets as a side effect of testing.
const path = require("node:path"),
  { spawnSync } = require("node:child_process"),
  { root: sourceRoot } = require("./lib/earth-source.cjs")
const root = path.resolve(__dirname, ".."),
  bin = name => path.join(root, "node_modules/.bin", name)
const workflows = {
  build: [
    [process.execPath, [path.join(sourceRoot, "scripts/build-earth.cjs")]],
  ],
  typecheck: [
    [bin("tsc"), ["--noEmit"]],
    [
      path.join(sourceRoot, "node_modules/.bin/tsc"),
      ["--project", "@xyzmaps/harp-examples/tsconfig.earth.json", "--noEmit"],
      sourceRoot,
    ],
  ],
  lint: [
    [
      bin("eslint"),
      [
        "src/components/map.tsx",
        "src/components/map3.tsx",
        "src/components/map4.tsx",
        "src/components/map5.tsx",
        "src/components/mapGraphics.tsx",
        "src/components/mapsBlock.tsx",
        "scripts/check-earth*.cjs",
        "scripts/check-map*.cjs",
        "scripts/test-earth*.cjs",
        "scripts/test-harp-continuity.cjs",
        "scripts/lib/*.cjs",
        "scripts/maps.cjs",
        "scripts/import-earth.cjs",
        "scripts/lint-earth-source.cjs",
        "scripts/serve-earth-preview.cjs",
      ],
    ],
    [process.execPath, ["scripts/lint-earth-source.cjs"]],
  ],
  unit: [
    [
      process.execPath,
      [
        "--test",
        ...require("node:fs")
          .readdirSync(__dirname)
          .filter(name => /^test-.*\.cjs$/.test(name))
          .sort()
          .map(name => path.join(__dirname, name)),
      ],
    ],
    [process.execPath, ["scripts/test-maps.cjs"], sourceRoot],
  ],
  smoke: [
    [process.execPath, ["scripts/check-site-smoke.cjs"]],
    [process.execPath, ["scripts/check-earth-startup.cjs"]],
    [
      process.execPath,
      ["scripts/check-earth-terrain-retreat.cjs"],
      root,
      { EARTH_TEST_FIXTURE_ONLY: "1", EARTH_TEST_DISPLAY: "960x640x1" },
    ],
  ],
  browser: [
    "check-earth-dynamics",
    "check-earth-visual-motion",
    "check-earth-imagery-cache",
    "check-earth-streaming",
    "check-earth-provider-recovery",
    "check-earth-stationary",
    "check-earth-base-surface",
    "check-earth-cloud-atlas",
    "check-earth-cloud-depth",
    "check-map-continuity",
    "check-earth-terrain-budget",
    "check-earth-terrain-morph",
    "check-earth-terrain-retreat",
    "check-earth-terrain-decoding",
    "check-earth-bundled-relief",
    "check-earth-regional-shadows",
    "check-earth-comparison",
    "check-earth-layers",
    "check-earth-lifecycle",
    "check-map-graphics",
  ].map(name => [process.execPath, ["scripts/" + name + ".cjs"]]),
  "browser-source": [
    "check-earth-clouds",
    "check-earth-cloud-repetition",
    "check-earth-cloud-precision",
  ].map(name => [process.execPath, ["scripts/" + name + ".cjs"]]),
  format: [
    [
      bin("prettier"),
      [
        "--check",
        "src/components/map*.tsx",
        "scripts/check-earth*.cjs",
        "scripts/check-map*.cjs",
        "scripts/test-earth*.cjs",
        "scripts/test-harp-continuity.cjs",
        "scripts/lib/*.cjs",
        "scripts/maps.cjs",
        "scripts/import-earth.cjs",
        "scripts/lint-earth-source.cjs",
        "scripts/serve-earth-preview.cjs",
      ],
    ],
    [
      path.join(sourceRoot, "node_modules/.bin/prettier"),
      [
        "--check",
        "@xyzmaps/harp-examples/src/earth/*.{js,ts,mjs}",
        "@xyzmaps/harp-earth/*.ts",
        "@xyzmaps/harp-earth/src/*.{js,ts,mjs}",
        "@xyzmaps/harp-terrain-datasource/raster/*.{js,ts}",
        "@xyzmaps/harp-examples/src/terrain-only/*.ts",
        "scripts/build-terrain-only.cjs",
        "scripts/map-webpack.cjs",
        "scripts/build-earth.cjs",
      ],
      sourceRoot,
    ],
  ],
}
const workflow = workflows[process.argv[2]]
if (!workflow) {
  console.error("Choose maps workflow:", Object.keys(workflows).join(", "))
  process.exitCode = 1
} else
  for (const [command, args, cwd = root, env] of workflow) {
    const result = spawnSync(command, args, {
      cwd,
      stdio: "inherit",
      env: { ...process.env, ...env },
    })
    if (result.error) {
      console.error(result.error.message)
      process.exitCode = 1
      break
    }
    if (result.status !== 0) {
      process.exitCode = result.status || 1
      break
    }
  }
