;(() => {
  var e = {
      897: e => {
        const t = Array.from(
          { length: 28 },
          (e, t) => 2300 * (37e3 / 2300) ** (t / 27),
        )
        function a(e, t) {
          const a = e - t
          return a - Math.round(a)
        }
        e.exports = {
          WIDTH: 33,
          HALF_SPAN: 16e3,
          horizonRegion: function (e, t, a) {
            const r = (e * Math.PI) / 180,
              n = (t * Math.PI) / 180,
              o = Math.sin(r),
              s = Math.cos(r),
              i = Math.sin(n),
              l = Math.cos(n),
              h = -a.x * i + a.y * l,
              c = -a.x * o * l - a.y * o * i + a.z * s,
              d = a.x * s * l + a.y * s * i + a.z * o,
              f = Math.hypot(h, c)
            if (!(d > 0.035 && d < 0.46 && s > 0.08 && f > 0)) return
            const g = 2 * Math.PI * 6378137 * s
            return {
              x: (t + 180) / 360,
              y: (1 - Math.asinh(Math.tan(r)) / Math.PI) / 2,
              span: 16e3 / g,
              dx: h / (f * g),
              dy: -c / (f * g),
              slope: d / f,
              azimuth: Math.atan2(h, c),
            }
          },
          horizonField: function (e, a) {
            const r = new Float32Array(1089)
            for (let n = 0; n < 33; n++) {
              const o = e.y + ((2 * n) / 32 - 1) * e.span
              for (let s = 0; s < 33; s++) {
                const i = e.x + ((2 * s) / 32 - 1) * e.span
                let l = -16e3
                for (const r of t) {
                  const t = a(i + e.dx * r, o + e.dy * r)
                  l = Math.max(l, t - r * e.slope - (r * r) / 12756274)
                }
                r[33 * n + s] = l
              }
            }
            return r
          },
          wrappedDelta: a,
          covers: function (e, t) {
            if (!e || t.level < 10) return !1
            const r = 2 ** t.level
            return (
              Math.abs(a((t.column + 0.5) / r, e.x)) <= e.span + 0.5 / r &&
              Math.abs((t.row + 0.5) / r - e.y) <= e.span + 0.5 / r
            )
          },
          encodeHorizon: function (e) {
            const t = new Uint8Array(4 * e.length)
            for (let a = 0; a < e.length; a++) {
              const r = Math.round(
                65535 * Math.min(1, Math.max(0, (e[a] + 2e3) / 12e3)),
              )
              ;((t[4 * a] = r >>> 8),
                (t[4 * a + 1] = 255 & r),
                (t[4 * a + 3] = 255))
            }
            return t
          },
        }
      },
      548: (e, t, a) => {
        "use strict"
        ;(a.r(t), a.d(t, { baselineHeights: () => l, baselinePage: () => i }))
        const r = "TerrainRasterError"
        function n(e) {
          return Object.assign(
            new Error(e instanceof Error ? e.message : String(e)),
            { name: r },
          )
        }
        const o = new Map(),
          s = Int16Array.from({ length: 256 }, (e, t) =>
            Math.round(9e3 * (t / 255) ** 2),
          )
        function i(e) {
          let t = o.get(e.page)
          return (
            t ||
              (t = (async function (e) {
                const t =
                    e.raster instanceof Blob
                      ? e.raster
                      : new Blob([e.raster], { type: "image/webp" }),
                  a = await createImageBitmap(t, {
                    colorSpaceConversion: "none",
                    premultiplyAlpha: "none",
                  }).catch(e => {
                    throw n(e)
                  }),
                  r = e.size + 2,
                  o = new OffscreenCanvas(r, r)
                try {
                  if (a.width !== r || a.height !== r)
                    throw n("Invalid bundled elevation dimensions")
                  const e = o.getContext("2d", { willReadFrequently: !0 })
                  if (!e) throw Error("Elevation canvas unavailable")
                  e.drawImage(a, 0, 0)
                  const t = e.getImageData(0, 0, r, r).data,
                    i = new Int16Array(r * r)
                  for (let e = 0, a = 0; e < i.length; e++, a += 4) {
                    const r = t[a + 3]
                    i[e] = 0 === r ? 0 : 255 === r ? s[t[a]] : -s[t[a]]
                  }
                  return i
                } finally {
                  ;(a.close(), (o.width = o.height = 1))
                }
              })(e).catch(t => {
                throw (o.delete(e.page), t)
              })),
            o.delete(e.page),
            o.set(e.page, t),
            o.size > 3 && o.delete(o.keys().next().value),
            t
          )
        }
        async function l(e) {
          const t = await i(e),
            a = e.size / e.scale,
            r = Math.max(8, Math.min(128, Math.ceil(a))),
            n = new Float32Array(r ** 2)
          let o = 1 / 0,
            s = -1 / 0
          const l = e.size + 2
          for (let i = 0; i < r; i++) {
            const h = 0.5 + (e.y + (i + 0.5) / r) * a,
              c = Math.floor(h),
              d = h - c
            for (let h = 0; h < r; h++) {
              const f = 0.5 + (e.x + (h + 0.5) / r) * a,
                g = Math.floor(f),
                p = f - g,
                u = c * l + g,
                w =
                  (t[u] * (1 - p) + t[u + 1] * p) * (1 - d) +
                  (t[u + l] * (1 - p) + t[u + l + 1] * p) * d
              ;((n[i * r + h] = w), (o = Math.min(o, w)), (s = Math.max(s, w)))
            }
          }
          return { width: r, heights: n, minHeight: o, maxHeight: s }
        }
      },
      144: (e, t, a) => {
        "use strict"
        function r(e, t) {
          return t
            ? t.aborted
              ? Promise.reject(t.reason)
              : new Promise((a, r) => {
                  const n = () => {
                    ;(t.removeEventListener("abort", n), r(t.reason))
                  }
                  ;(t.addEventListener("abort", n, { once: !0 }),
                    e.then(
                      e => {
                        ;(t.removeEventListener("abort", n), a(e))
                      },
                      e => {
                        ;(t.removeEventListener("abort", n), r(e))
                      },
                    ))
                })
            : e
        }
        ;(a.r(t), a.d(t, { TerrainBaseline: () => n }))
        class n {
          controller = new AbortController()
          coverage
          pages = new Map()
          failed = new Map()
          stats = { pages: 0, bytes: 0, tiles: 0 }
          failedFile(e) {
            this.controller.signal.aborted ||
              (this.failed.set(e, performance.now() + 3e4),
              this.failed.size > 24 &&
                this.failed.delete(this.failed.keys().next().value))
          }
          async rejectPage({ page: e, raster: t }) {
            const a = this.pages.get(e)
            a &&
              (await a.catch(() => {})) === t &&
              this.pages.get(e) === a &&
              (this.pages.delete(e), this.failedFile(e + ".webp"))
          }
          async readFile(e, t, a) {
            this.controller.signal.throwIfAborted()
            const r = this.failed.get(e)
            if (!t && void 0 !== r && performance.now() < r)
              throw Error("Bundled elevation awaits repair")
            try {
              const t = new AbortController(),
                n = () => t.abort()
              this.controller.signal.addEventListener("abort", n, { once: !0 })
              const o = setTimeout(n, 15e3)
              let s
              try {
                const n = await fetch("resources/earth/terrain-base-v1/" + e, {
                  signal: t.signal,
                  cache: void 0 === r ? "default" : "reload",
                })
                if (!n.ok) throw Error("Bundled elevation unavailable")
                s = await a(n)
              } finally {
                ;(clearTimeout(o),
                  this.controller.signal.removeEventListener("abort", n))
              }
              return (this.failed.delete(e), s)
            } catch (t) {
              throw (this.failedFile(e), t)
            }
          }
          async read(e, t, a = !1) {
            ;(this.controller.signal.throwIfAborted(),
              t?.throwIfAborted(),
              (this.coverage ??= this.readFile("coverage.json", a, async e => {
                const t = await e.json()
                if (
                  !Array.isArray(t) ||
                  5 !== t.length ||
                  !t.every(
                    (e, t) =>
                      "string" == typeof e &&
                      e.length === 2 * Math.ceil(4 ** t / 8) &&
                      /^[a-f0-9]+$/i.test(e),
                  )
                )
                  throw Error("Invalid bundled elevation coverage")
                return t
              }).catch(e => {
                throw ((this.coverage = void 0), e)
              })))
            const n = await r(this.coverage, t)
            t?.throwIfAborted()
            const o = Math.min(4, e.level),
              s = 2 ** (e.level - o),
              i = Math.floor(e.column / s),
              l = Math.floor(e.row / s),
              h = l * 2 ** o + i,
              c = 2 * (h >>> 3)
            if (!(parseInt(n[o].slice(c, c + 2), 16) & (1 << (7 & h)))) return
            const d = o + "-" + i + "-" + l
            let f = this.pages.get(d)
            if (!f) {
              f = this.readFile(d + ".webp", a, async e => {
                const t = await e.blob(),
                  a = new DataView(await t.slice(0, 12).arrayBuffer())
                if (
                  a.byteLength < 12 ||
                  1380533830 !== a.getUint32(0) ||
                  1464156752 !== a.getUint32(8)
                )
                  throw Error("Invalid bundled elevation page")
                return (this.stats.pages++, (this.stats.bytes += t.size), t)
              })
              const e = f
              f.catch(() => {
                this.pages.get(d) === e && this.pages.delete(d)
              })
            }
            ;(this.pages.delete(d),
              this.pages.set(d, f),
              this.pages.size > 24 &&
                this.pages.delete(this.pages.keys().next().value))
            const g = await r(f, t)
            return (
              t?.throwIfAborted(),
              this.stats.tiles++,
              {
                kind: "bundled-relief",
                page: d,
                raster: g,
                x: e.column % s,
                y: e.row % s,
                scale: s,
                size: 4 === o ? 1024 : 128,
              }
            )
          }
          dispose() {
            ;(this.controller.abort(), this.pages.clear(), this.failed.clear())
          }
        }
      },
    },
    t = {}
  function a(r) {
    var n = t[r]
    if (void 0 !== n) return n.exports
    var o = (t[r] = { exports: {} })
    return (e[r](o, o.exports, a), o.exports)
  }
  ;((a.d = (e, t) => {
    for (var r in t)
      a.o(t, r) &&
        !a.o(e, r) &&
        Object.defineProperty(e, r, { enumerable: !0, get: t[r] })
  }),
    (a.o = (e, t) => Object.prototype.hasOwnProperty.call(e, t)),
    (a.r = e => {
      ;("undefined" != typeof Symbol &&
        Symbol.toStringTag &&
        Object.defineProperty(e, Symbol.toStringTag, { value: "Module" }),
        Object.defineProperty(e, "__esModule", { value: !0 }))
    }),
    (() => {
      const { TerrainBaseline: e } = a(144),
        { baselinePage: t } = a(548),
        { horizonField: r } = a(897),
        n = new e()
      self.onmessage = async ({ data: e }) => {
        try {
          const a = new Map(),
            o = [],
            s = Math.floor(16 * (e.x - e.span + Math.min(0, 37e3 * e.dx))),
            i = Math.floor(16 * (e.x + e.span + Math.max(0, 37e3 * e.dx))),
            l = Math.max(
              0,
              Math.floor(16 * (e.y - e.span + Math.min(0, 37e3 * e.dy))),
            ),
            h = Math.min(
              15,
              Math.floor(16 * (e.y + e.span + Math.max(0, 37e3 * e.dy))),
            )
          for (let e = l; e <= h; e++)
            for (let r = s; r <= i; r++) {
              const s = ((r % 16) + 16) % 16
              o.push(
                n.read({ level: 4, column: s, row: e }).then(async r => {
                  r && a.set(16 * e + s, await t(r))
                }),
              )
            }
          await Promise.all(o)
          const c = r(e, (e, t) => {
            const r = 16 * (e - Math.floor(e)),
              n = Math.max(0, Math.min(15.999999999, 16 * t)),
              o = Math.floor(r),
              s = Math.floor(n),
              i = a.get(16 * s + o)
            if (!i) return 0
            const l = 1024 * (r - o) + 0.5,
              h = 1024 * (n - s) + 0.5,
              c = Math.floor(l),
              d = Math.floor(h),
              f = l - c,
              g = h - d,
              p = 1026 * d + c
            return (
              (i[p] * (1 - f) + i[p + 1] * f) * (1 - g) +
              (i[p + 1026] * (1 - f) + i[p + 1027] * f) * g
            )
          })
          self.postMessage({ region: e, heights: c, bytes: n.stats.bytes }, [
            c.buffer,
          ])
        } catch {
          self.postMessage({ unavailable: !0 })
        }
      }
    })())
})()
//# sourceMappingURL=earth-horizon.2b56a6c99fe3.js.map
