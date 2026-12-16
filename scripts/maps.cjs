// Explicit map workflows; never refresh served assets as a side effect of testing.
const path = require("node:path"),
  { execFileSync } = require("node:child_process")
const root = path.resolve(__dirname, ".."),
  bin = name => path.join(root, "node_modules/.bin", name)
const workflows = {
  typecheck: [[bin("tsc"), ["--noEmit"]]],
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
        "scripts/lib/*.cjs",
        "scripts/maps.cjs",
        "scripts/import-earth.cjs",
        "scripts/serve-earth-preview.cjs",
      ],
    ],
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
  ],
  smoke: [
    [process.execPath, ["scripts/check-site-smoke.cjs"]],
    [process.execPath, ["scripts/check-earth-startup.cjs"]],
  ],
  browser: [[process.execPath, ["scripts/check-map-graphics.cjs"]]],
  format: [
    [
      bin("prettier"),
      [
        "--check",
        "src/components/map*.tsx",
        "scripts/check-earth*.cjs",
        "scripts/check-map*.cjs",
        "scripts/test-earth*.cjs",
        "scripts/lib/*.cjs",
        "scripts/maps.cjs",
        "scripts/import-earth.cjs",
        "scripts/serve-earth-preview.cjs",
      ],
    ],
  ],
}
const workflow = workflows[process.argv[2]]
if (!workflow) {
  console.error("Choose maps workflow:", Object.keys(workflows).join(", "))
  process.exitCode = 1
} else
  for (const [command, args] of workflow)
    execFileSync(command, args, {
      cwd: root,
      stdio: "inherit",
    })
