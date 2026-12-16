// Verify an entire source-built asset set before replacing the served directory.
const fs = require("node:fs/promises"),
  path = require("node:path"),
  crypto = require("node:crypto")
const hash = buffer => crypto.createHash("sha256").update(buffer).digest("hex")
async function verify(directory) {
  const manifest = JSON.parse(
    await fs.readFile(path.join(directory, "earth-build.json"), "utf8"),
  )
  if (
    manifest.format !== 1 ||
    !manifest.sourceRevision ||
    !manifest.inputHash ||
    !manifest.lockHash
  )
    throw Error("Unsupported or incomplete Earth build manifest")
  for (const name of [
    "rendering_globe-atmosphere.html",
    "rendering_globe-atmosphere_bundle.js",
    "decoder.bundle.js",
    "earth-decoder.bundle.js",
    "earth-road-worker.bundle.js",
    "earth-road-worker.LICENSE.txt",
    "resources/earth-theme.json",
    "resources/earth/opening-surface.json",
    "resources/earth/opening-preview.js",
    "resources/earth/embed.js",
    "resources/earth/embed.d.ts",
    "resources/earth/earth-data/usgs-ept/index.json",
    "resources/earth/earth-data/mapped-buildings/index.json",
    "resources/earth/earth-data/street-lamps.pmtiles",
    "resources/earth/earth-data/luxembourg-2020/tileset.json",
    "resources/earth/terrain-packs/usgs-3dep-v1/manifest.json",
    "resources/earth/background/surface.webp",
    "resources/earth/background/surface-2k.webp",
    "resources/earth/background/surface-medium.webp",
    "resources/earth/background/surface-relief.webp",
    "resources/earth/background/ocean-mask.webp",
    "resources/earth/background/ocean-clearance.bin",
    "resources/earth/background/lights.webp",
    "resources/earth/background/credits.html",
    "resources/earth/night-lights.jpg",
    "resources/earth/clouds.jpg",
    "resources/earth/cloud-noise.webp",
    "resources/earth/cloud-coverage.webp",
    "resources/earth/night/global.webp",
  ])
    if (!manifest.assets[name])
      throw Error("Missing required Earth asset: " + name)
  for (const [name, expected] of Object.entries(manifest.assets)) {
    const file = path.resolve(directory, name)
    if (
      !file.startsWith(path.resolve(directory) + path.sep) ||
      path.isAbsolute(name)
    )
      throw Error("Unsafe asset path: " + name)
    const content = await fs.readFile(file)
    if (hash(content) !== expected)
      throw Error("Earth asset checksum mismatch: " + name)
    if (
      name.endsWith(".js") &&
      /pk\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/.test(content.toString("utf8"))
    )
      throw Error("Earth build contains a literal Mapbox token")
  }
  // A versioned entry and its legacy alias must describe the same build. Old
  // manifests without a hashed entry remain importable during a rollout.
  const aliasMatches = (entry, alias) =>
    manifest.assets[entry] === manifest.assets[alias] ||
    (manifest.legacyAliases?.[alias] &&
      manifest.legacyAliases[alias] === manifest.assets[alias])
  for (const [page, alias, entryPattern] of [
    [
      "rendering_globe-atmosphere.html",
      "rendering_globe-atmosphere_bundle.js",
      /^rendering_globe-atmosphere_bundle(?:\.[a-f0-9]{12})?\.js$/,
    ],
    [
      "earth-background.html",
      "earth-background.bundle.js",
      /^earth-background\.bundle(?:\.[a-f0-9]{12})?\.js$/,
    ],
  ]) {
    if (!manifest.assets[page]) continue // Older releases have no background document.
    const html = await fs.readFile(path.join(directory, page), "utf8")
    const scripts = [
      ...html.matchAll(/<script\b[^>]*?\ssrc\s*=\s*["']([^"']+)["']/gi),
    ].map(match => match[1])
    for (const src of scripts)
      if (!Object.hasOwn(manifest.assets, src))
        throw Error("Missing Earth script: " + src)
    const entries = scripts.filter(src => entryPattern.test(src))
    if (entries.length !== 1)
      throw Error("Expected exactly one Earth entry in " + page)
    if (!aliasMatches(entries[0], alias))
      throw Error(
        "Mismatched versioned Earth entry and legacy alias in " + page,
      )
    for (const match of html.matchAll(
      /<meta name=["']earth-worker-(earth-(?:decoder|horizon|noise|bc7|lidar|canopy|weather|road-worker))["'] content=["'](earth-(?:decoder|horizon|noise|bc7|lidar|canopy|weather|road-worker)\.[a-f0-9]{12}\.js)["']/g,
    )) {
      const [, worker, entry] = match
      if (
        !entry.startsWith(worker + ".") ||
        !manifest.assets[entry] ||
        !aliasMatches(entry, worker + ".bundle.js")
      )
        throw Error("Mismatched versioned Earth worker and legacy alias")
    }
    for (const match of html.matchAll(
      /<meta name=["']earth-versioned-asset["'] content=["']((?:[0-9]+|earth-[a-z0-9-]+|earth-background\.bundle|rendering_globe-atmosphere_bundle)\.[a-f0-9]{12}\.js)["']/g,
    ))
      if (!manifest.assets[match[1]])
        throw Error("Missing versioned Earth asset: " + match[1])
  }
  return manifest
}
// Keep the immediately previous HTML-referenced immutable scripts available
// while a deployment switches. A browser can receive old HTML just before the
// switch and request its scripts immediately afterwards. Only verified prior
// assets are retained, and the next import drops older unreferenced versions.
async function retainPreviousEntries(destination, staging, manifest) {
  let previous
  try {
    previous = JSON.parse(
      await fs.readFile(path.join(destination, "earth-build.json"), "utf8"),
    )
  } catch {
    previous = { assets: {} }
  }
  if (previous.format !== 1 || !previous.assets) previous = { assets: {} }
  const names = new Set()
  // Reimporting unchanged entry pages does not advance the rollout.
  if (
    ["rendering_globe-atmosphere.html", "earth-background.html"].every(
      page => previous.assets[page] === manifest.assets[page],
    ) &&
    Array.isArray(previous.retainedAssets)
  ) {
    for (const name of previous.retainedAssets)
      if (
        previous.assets[name] &&
        /^(?:[0-9]+|earth-[a-z0-9-]+|earth-background\.bundle|rendering_globe-atmosphere_bundle)\.[a-f0-9]{12}\.js(?:\.LICENSE\.txt)?$/.test(
          name,
        )
      )
        names.add(name)
  }
  let legacyInteractive = false,
    legacyBackground = false
  for (const page of [
    "rendering_globe-atmosphere.html",
    "earth-background.html",
  ]) {
    let html
    try {
      html = await fs.readFile(path.join(destination, page), "utf8")
    } catch {
      continue
    }
    if (
      page === "rendering_globe-atmosphere.html" &&
      /src=["']rendering_globe-atmosphere_bundle\.js["']/.test(html)
    )
      legacyInteractive = true
    if (
      page === "earth-background.html" &&
      /src=["']earth-background\.bundle\.js["']/.test(html)
    )
      legacyBackground = true
    for (const match of html.matchAll(
      /src=["']((?:earth-shared|earth-background\.bundle|rendering_globe-atmosphere_bundle)\.[a-f0-9]{12}\.js)["']/g,
    )) {
      names.add(match[1])
      names.add(match[1] + ".LICENSE.txt")
    }
    for (const match of html.matchAll(
      /<meta name=["']earth-worker-(earth-(?:decoder|horizon|noise|bc7|lidar|canopy|weather|road-worker))["'] content=["'](earth-(?:decoder|horizon|noise|bc7|lidar|canopy|weather|road-worker)\.[a-f0-9]{12}\.js)["']/g,
    )) {
      if (!match[2].startsWith(match[1] + ".")) continue
      names.add(match[2])
      names.add(match[2] + ".LICENSE.txt")
    }
    for (const match of html.matchAll(
      /<meta name=["']earth-versioned-asset["'] content=["']((?:[0-9]+|earth-[a-z0-9-]+|earth-background\.bundle|rendering_globe-atmosphere_bundle)\.[a-f0-9]{12}\.js)["']/g,
    )) {
      names.add(match[1])
      names.add(match[1] + ".LICENSE.txt")
    }
  }
  const retained = []
  // During the first migration only, old HTML still requests fixed URLs.
  // Preserve those exact files so its old shared chunk, entry and decoder
  // remain mutually compatible. The new HTML uses its hashed files instead.
  if (legacyInteractive || legacyBackground) {
    let priorNames = []
    try {
      priorNames = await fs.readdir(destination)
    } catch {
      /* First import has no previous directory. */
    }
    const aliases = priorNames.filter(name =>
      /^(?:[0-9]+|earth-[a-z0-9-]+(?:\.bundle)?|decoder\.bundle|rendering_globe-atmosphere_bundle)\.js$/.test(
        name,
      ),
    )
    for (const alias of aliases) {
      for (const name of [alias, alias + ".LICENSE.txt"]) {
        let content
        try {
          content = await fs.readFile(path.join(destination, name))
        } catch {
          continue
        }
        const checksum = hash(content)
        if (previous.assets[name] && checksum !== previous.assets[name])
          continue
        if (
          name.endsWith(".js") &&
          /pk\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/.test(content.toString("utf8"))
        )
          continue
        await fs.writeFile(path.join(staging, name), content)
        manifest.assets[name] = checksum
        if (name === alias) (manifest.legacyAliases ||= {})[alias] = checksum
        retained.push(name)
      }
    }
  }
  for (const name of names) {
    if (manifest.assets[name]) continue
    let content
    try {
      content = await fs.readFile(path.join(destination, name))
    } catch {
      continue
    }
    const checksum = hash(content)
    if (previous.assets[name] && checksum !== previous.assets[name]) continue
    if (
      name.endsWith(".js") &&
      /pk\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/.test(content.toString("utf8"))
    )
      continue
    await fs.writeFile(path.join(staging, name), content)
    manifest.assets[name] = checksum
    retained.push(name)
  }
  if (retained.length) {
    manifest.retainedAssets = retained.sort()
    await fs.writeFile(
      path.join(staging, "earth-build.json"),
      JSON.stringify(manifest, null, 2) + "\n",
    )
  }
}
// Gatsby's development watcher can miss nested files after an atomic static
// directory replacement. Mirror only the verified Earth-owned output into an
// existing generated public/harp directory; never touch other public assets.
async function mirrorEarth(source, destination) {
  return replaceEarthDirectory(source, destination, true)
}
async function replaceEarthDirectory(source, destination, mirror = false) {
  const manifest = await verify(source)
  const parent = path.dirname(path.resolve(destination))
  await fs.mkdir(parent, { recursive: true })
  // Keep temporary files outside Gatsby's watched and published directories.
  const stagingParent =
    mirror || parent === path.resolve(__dirname, "../static")
      ? path.dirname(parent)
      : parent
  const staging = await fs.mkdtemp(path.join(stagingParent, ".earth-stage-"))
  const backup = staging + ".previous"
  let moved = false
  try {
    for (const name of [...Object.keys(manifest.assets), "earth-build.json"]) {
      const target = path.join(staging, name)
      await fs.mkdir(path.dirname(target), { recursive: true })
      await fs.copyFile(path.join(source, name), target)
    }
    if (!mirror) await retainPreviousEntries(destination, staging, manifest)
    await verify(staging)
    try {
      await fs.rename(destination, backup)
      moved = true
    } catch (error) {
      if (error.code !== "ENOENT") throw error
    }
    try {
      await fs.rename(staging, destination)
    } catch (error) {
      if (moved) await fs.rename(backup, destination)
      throw error
    }
    if (moved) await fs.rm(backup, { recursive: true, force: true })
    return manifest
  } finally {
    await fs.rm(staging, { recursive: true, force: true })
  }
}
async function mirrorDevelopmentIfPresent(destination) {
  const siteRoot = path.resolve(__dirname, "..")
  if (path.resolve(destination) !== path.join(siteRoot, "static/harp")) return
  const publicEarth = path.join(siteRoot, "public/harp")
  try {
    await fs.access(publicEarth)
  } catch {
    return
  }
  // Allow pending static-watch events to drain, and retry if a late event
  // changed the generated tree while it was being replaced.
  for (let attempt = 0; attempt < 2; attempt++) {
    await mirrorEarth(destination, publicEarth)
    await new Promise(resolve => setTimeout(resolve, 400))
    try {
      await verify(publicEarth)
      return
    } catch (error) {
      if (attempt === 1) throw error
    }
  }
}
async function importEarth(source, destination) {
  const manifest = await replaceEarthDirectory(source, destination)
  await mirrorDevelopmentIfPresent(destination)
  return manifest
}
module.exports = { verify, importEarth, mirrorEarth }
if (require.main === module) {
  const check = process.argv[2] === "--verify"
  const destination = path.resolve(process.argv[3] || "static/harp")
  const result = check
    ? verify(destination)
    : importEarth(
        path.resolve(
          process.argv[2] ||
            process.env.HARP_SRC ||
            "../photoreal-map/dist/earth",
        ),
        destination,
      )
  result
    .then(m =>
      console.log(
        check ? "Verified" : "Imported",
        "Earth build",
        m.sourceRevision,
        "input",
        m.inputHash,
      ),
    )
    .catch(error => {
      console.error(error.message)
      process.exitCode = 1
    })
}
