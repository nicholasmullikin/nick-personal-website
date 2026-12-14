// Check the exact source used by the site, including uncommitted local edits.
const { execFileSync } = require("node:child_process")
const { createHash } = require("node:crypto")
const fs = require("node:fs")
const path = require("node:path")
const { root } = require("./lib/earth-source.cjs")
const manifest = require("../static/harp/earth-build.json")
const hash = bytes => createHash("sha256").update(bytes).digest("hex")
const revision = execFileSync("git", ["rev-parse", "HEAD"], {
  cwd: root,
  encoding: "utf8",
}).trim()
if (revision !== manifest.sourceRevision)
  throw Error(`Expected renderer ${manifest.sourceRevision}, found ${revision}`)
const { inputs, inputHash, lockHash } = manifest
if (
  !inputs ||
  !lockHash ||
  inputs["yarn.lock"] !== lockHash ||
  hash(JSON.stringify(inputs)) !== inputHash
)
  throw Error("Invalid renderer input manifest")
// A staged addition can match the manifest while still missing from HEAD.
const changed = new Set(
  execFileSync("git", ["diff", "--name-only", "-z", "HEAD"], {
    cwd: root,
    encoding: "utf8",
  }).split("\0"),
)
const tracked = new Set(
  execFileSync("git", ["ls-files", "-z"], {
    cwd: root,
    encoding: "utf8",
  }).split("\0"),
)
for (const [name, expected] of Object.entries(inputs)) {
  if (
    changed.has(name) ||
    !tracked.has(name) ||
    hash(fs.readFileSync(path.join(root, name))) !== expected
  )
    throw Error("Missing or changed renderer input: " + name)
}
console.log(`Verified ${Object.keys(inputs).length} inputs at ${revision}`)
