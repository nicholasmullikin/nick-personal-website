;(self.webpackChunkharp_gl = self.webpackChunkharp_gl || []).push([
  [676],
  {
    2253: (t, e, n) => {
      const { PMTiles: r, SharedPromiseCache: i } = n(6611),
        { withDeadline: s } = n(4459)
      t.exports = {
        createRoofCatalog: function (t) {
          const e = new AbortController(),
            n = new Map(),
            o = new URL("/earth-data/mapped-buildings/", location.href),
            a = new i(24),
            l = new Map()
          let h,
            u = 0
          const c = []
          let f = 0,
            d = !1
          return {
            get: function (i) {
              if (d || performance.now() < f) return
              const p = i.column >> 2,
                g = i.row >> 2,
                v = p + 4096 * g
              let y = n.get(v)
              return y
                ? (n.delete(v), n.set(v, y), y)
                : c.length >= 16
                  ? null
                  : ((y = { done: !1, data: void 0, waiting: new Set() }),
                    n.set(v, y),
                    (y.promise = (async function (t, n) {
                      u < 4 ? u++ : await new Promise(t => c.push(t))
                      try {
                        if (d) return
                        const i = await (async function (t, n) {
                          h ??= s(e.signal, 15e3, async t => {
                            const e = await fetch(new URL("index.json", o), {
                              signal: t,
                            })
                            if (!e.ok) throw Error("Roof catalog unavailable")
                            return e.json()
                          })
                            .then(t => {
                              if (
                                "ERF4" !== t.format ||
                                !Array.isArray(t.regions)
                              )
                                throw Error("Unexpected roof catalog")
                              return new Set(t.regions)
                            })
                            .catch(t => {
                              throw ((h = void 0), t)
                            })
                          const i = (t >> 8) + "-" + (n >> 8) + ".pmtiles"
                          if (!(await h).has(i) || d) return
                          let u = l.get(i)
                          return (
                            u ||
                              ((u = new r(new URL(i, o).href, a)),
                              l.set(i, u),
                              l.size > 6 && l.delete(l.keys().next().value)),
                            u
                          )
                        })(t, n)
                        if (!i) return
                        return await s(e.signal, 15e3, e =>
                          i.getZxy(12, t, n, e),
                        )
                      } finally {
                        const t = c.shift()
                        t ? t() : u--
                      }
                    })(p, g)
                      .then(e => {
                        d ||
                          (e?.data?.byteLength >= 4 &&
                            e.data.byteLength <= 2e6 &&
                            (y.data = e.data),
                          y.data && y.waiting.size && t(y.waiting))
                      })
                      .catch(() => {
                        ;(n.delete(v), (f = performance.now() + 3e4))
                      })
                      .finally(() => {
                        ;((y.done = !0), y.waiting.clear())
                        for (const [t, e] of n) {
                          if (n.size <= 16) break
                          e.done && n.delete(t)
                        }
                      })),
                    y)
            },
            dispose() {
              ;((d = !0), e.abort())
              for (const t of c.splice(0)) t()
              ;(n.clear(), l.clear())
            },
          }
        },
      }
    },
    1689: (t, e) => {
      "use strict"
      ;((e.deflate = Mt),
        (e.deflateSync = Ct),
        (e.inflate = At),
        (e.inflateSync = kt),
        (e.gzip = Dt),
        (e.compress = Dt),
        (e.gzipSync = It),
        (e.compressSync = It),
        (e.gunzip = Rt),
        (e.gunzipSync = $t),
        (e.zlib = function (t, e, n) {
          return (
            n || ((n = e), (e = {})),
            "function" != typeof n && I(7),
            lt(
              t,
              e,
              [
                et,
                it,
                function () {
                  return [Ht]
                },
              ],
              function (t) {
                return ot(Ht(t.data[0], t.data[1]))
              },
              4,
              n,
            )
          )
        }),
        (e.zlibSync = Ht),
        (e.unzlib = Kt),
        (e.unzlibSync = Wt),
        (e.gzip = Dt),
        (e.compress = Dt),
        (e.decompress = function (t, e, n) {
          return (
            n || ((n = e), (e = {})),
            "function" != typeof n && I(7),
            31 == t[0] && 139 == t[1] && 8 == t[2]
              ? Rt(t, e, n)
              : 8 != (15 & t[0]) || t[0] >> 4 > 7 || ((t[0] << 8) | t[1]) % 31
                ? At(t, e, n)
                : Kt(t, e, n)
          )
        }),
        (e.decompressSync = function (t, e) {
          return 31 == t[0] && 139 == t[1] && 8 == t[2]
            ? $t(t, e)
            : 8 != (15 & t[0]) || t[0] >> 4 > 7 || ((t[0] << 8) | t[1]) % 31
              ? kt(t, e)
              : Wt(t, e)
        }),
        (e.strToU8 = te),
        (e.strFromU8 = ee),
        (e.zip = function (t, e, n) {
          ;(n || ((n = e), (e = {})), "function" != typeof n && I(7))
          var r = {}
          qt(t, "", r, e)
          var s = Object.keys(r),
            o = s.length,
            a = 0,
            l = 0,
            h = o,
            u = new Array(o),
            c = [],
            f = function () {
              for (var t = 0; t < c.length; ++t) c[t]()
            },
            d = function (t, e) {
              ye(function () {
                n(t, e)
              })
            }
          ye(function () {
            d = n
          })
          var p = function () {
            var t = new i(l + 22),
              e = a,
              n = l - a
            l = 0
            for (var r = 0; r < h; ++r) {
              var s = u[r]
              try {
                var o = s.c.length
                ae(t, l, s, s.f, s.u, o)
                var c = 30 + s.f.length + oe(s.extra),
                  f = l + c
                ;(t.set(s.c, f),
                  ae(t, a, s, s.f, s.u, o, l, s.m),
                  (a += 16 + c + (s.m ? s.m.length : 0)),
                  (l = f + o))
              } catch (t) {
                return d(t, null)
              }
            }
            ;(le(t, a, u.length, n, e), d(null, t))
          }
          o || p()
          for (
            var g = function (t) {
                var e = s[t],
                  n = r[e],
                  i = n[0],
                  h = n[1],
                  g = q(),
                  v = i.length
                g.p(i)
                var y = te(e),
                  m = y.length,
                  w = h.comment,
                  b = w && te(w),
                  x = b && b.length,
                  z = oe(h.extra),
                  T = 0 == h.level ? 0 : 8,
                  M = function (n, r) {
                    if (n) (f(), d(n, null))
                    else {
                      var i = r.length
                      ;((u[t] = J(h, {
                        size: v,
                        crc: g.d(),
                        c: r,
                        f: y,
                        m: b,
                        u: m != e.length || (b && w.length != x),
                        compression: T,
                      })),
                        (a += 30 + m + z + i),
                        (l += 76 + 2 * (m + z) + (x || 0) + i),
                        --o || p())
                    }
                  }
                if ((m > 65535 && M(I(11, 0, 1), null), T))
                  if (v < 16e4)
                    try {
                      M(null, Ct(i, h))
                    } catch (t) {
                      M(t, null)
                    }
                  else c.push(Mt(i, h, M))
                else M(null, i)
              },
              v = 0;
            v < h;
            ++v
          )
            g(v)
          return f
        }),
        (e.zipSync = function (t, e) {
          e || (e = {})
          var n = {},
            r = []
          qt(t, "", n, e)
          var s = 0,
            o = 0
          for (var a in n) {
            var l = n[a],
              h = l[0],
              u = l[1],
              c = 0 == u.level ? 0 : 8,
              f = (M = te(a)).length,
              d = u.comment,
              p = d && te(d),
              g = p && p.length,
              v = oe(u.extra)
            f > 65535 && I(11)
            var y = c ? Ct(h, u) : h,
              m = y.length,
              w = q()
            ;(w.p(h),
              r.push(
                J(u, {
                  size: h.length,
                  crc: w.d(),
                  c: y,
                  f: M,
                  m: p,
                  u: f != a.length || (p && d.length != g),
                  o: s,
                  compression: c,
                }),
              ),
              (s += 30 + f + v + m),
              (o += 76 + 2 * (f + v) + (g || 0) + m))
          }
          for (
            var b = new i(o + 22), x = s, z = o - s, T = 0;
            T < r.length;
            ++T
          ) {
            var M = r[T]
            ae(b, M.o, M, M.f, M.u, M.c.length)
            var C = 30 + M.f.length + oe(M.extra)
            ;(b.set(M.c, M.o + C),
              ae(b, s, M, M.f, M.u, M.c.length, M.o, M.m),
              (s += 16 + C + (M.m ? M.m.length : 0)))
          }
          return (le(b, s, r.length, z, x), b)
        }),
        (e.unzip = function (t, e, n) {
          ;(n || ((n = e), (e = {})), "function" != typeof n && I(7))
          var r = [],
            s = function () {
              for (var t = 0; t < r.length; ++t) r[t]()
            },
            o = {},
            a = function (t, e) {
              ye(function () {
                n(t, e)
              })
            }
          ye(function () {
            a = n
          })
          for (var l = t.length - 22; 101010256 != ft(t, l); --l)
            if (!l || t.length - l > 65558) return (a(I(13, 0, 1), null), s)
          var h = ct(t, l + 8)
          if (h) {
            var u = h,
              c = ft(t, l + 16),
              f = 117853008 == ft(t, l - 20)
            if (f) {
              var d = ft(t, l - 12)
              ;(f = 101075792 == ft(t, d)) &&
                ((u = h = ft(t, d + 32)), (c = ft(t, d + 48)))
            }
            for (
              var p = e && e.filter,
                g = function (e) {
                  var n = ie(t, c, f),
                    l = n[0],
                    u = n[1],
                    d = n[2],
                    g = n[3],
                    v = n[4],
                    y = n[5],
                    m = re(t, y)
                  c = v
                  var w = function (t, e) {
                    t ? (s(), a(t, null)) : (e && (o[g] = e), --h || a(null, o))
                  }
                  if (
                    !p ||
                    p({ name: g, size: u, originalSize: d, compression: l })
                  )
                    if (l)
                      if (8 == l) {
                        var b = t.subarray(m, m + u)
                        if (d < 524288 || u > 0.8 * d)
                          try {
                            w(null, kt(b, { out: new i(d) }))
                          } catch (t) {
                            w(t, null)
                          }
                        else r.push(At(b, { size: d }, w))
                      } else w(I(14, "unknown compression type " + l, 1), null)
                    else w(null, S(t, m, m + u))
                  else w(null, null)
                },
                v = 0;
              v < u;
              ++v
            )
              g()
          } else a(null, {})
          return s
        }),
        (e.unzipSync = function (t, e) {
          for (var n = {}, r = t.length - 22; 101010256 != ft(t, r); --r)
            (!r || t.length - r > 65558) && I(13)
          var s = ct(t, r + 8)
          if (!s) return {}
          var o = ft(t, r + 16),
            a = 117853008 == ft(t, r - 20)
          if (a) {
            var l = ft(t, r - 12)
            ;(a = 101075792 == ft(t, l)) &&
              ((s = ft(t, l + 32)), (o = ft(t, l + 48)))
          }
          for (var h = e && e.filter, u = 0; u < s; ++u) {
            var c = ie(t, o, a),
              f = c[0],
              d = c[1],
              p = c[2],
              g = c[3],
              v = c[4],
              y = c[5],
              m = re(t, y)
            ;((o = v),
              (h &&
                !h({ name: g, size: d, originalSize: p, compression: f })) ||
                (f
                  ? 8 == f
                    ? (n[g] = kt(t.subarray(m, m + d), { out: new i(p) }))
                    : I(14, "unknown compression type " + f)
                  : (n[g] = S(t, m, m + d))))
          }
          return n
        }))
      var n = {},
        r = function (t, e, r, i, s) {
          var o = new Worker(
            n[e] ||
              (n[e] = URL.createObjectURL(
                new Blob(
                  [
                    t +
                      ';addEventListener("error",function(e){e=e.error;postMessage({$e$:[e.message,e.code,e.stack]})})',
                  ],
                  { type: "text/javascript" },
                ),
              )),
          )
          return (
            (o.onmessage = function (t) {
              var e = t.data,
                n = e.$e$
              if (n) {
                var r = new Error(n[0])
                ;((r.code = n[1]), (r.stack = n[2]), s(r, null))
              } else s(null, e)
            }),
            o.postMessage(r, i),
            o
          )
        },
        i = Uint8Array,
        s = Uint16Array,
        o = Int32Array,
        a = new i([
          0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4,
          4, 5, 5, 5, 5, 0, 0, 0, 0,
        ]),
        l = new i([
          0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10,
          10, 11, 11, 12, 12, 13, 13, 0, 0,
        ]),
        h = new i([
          16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15,
        ]),
        u = function (t, e) {
          for (var n = new s(31), r = 0; r < 31; ++r) n[r] = e += 1 << t[r - 1]
          var i = new o(n[30])
          for (r = 1; r < 30; ++r)
            for (var a = n[r]; a < n[r + 1]; ++a) i[a] = ((a - n[r]) << 5) | r
          return { b: n, r: i }
        },
        c = u(a, 2),
        f = c.b,
        d = c.r
      ;((f[28] = 258), (d[258] = 28))
      for (
        var p = u(l, 0), g = p.b, v = p.r, y = new s(32768), m = 0;
        m < 32768;
        ++m
      ) {
        var w = ((43690 & m) >> 1) | ((21845 & m) << 1)
        ;((w =
          ((61680 & (w = ((52428 & w) >> 2) | ((13107 & w) << 2))) >> 4) |
          ((3855 & w) << 4)),
          (y[m] = (((65280 & w) >> 8) | ((255 & w) << 8)) >> 1))
      }
      var b = function (t, e, n) {
          for (var r = t.length, i = 0, o = new s(e); i < r; ++i)
            t[i] && ++o[t[i] - 1]
          var a,
            l = new s(e)
          for (i = 1; i < e; ++i) l[i] = (l[i - 1] + o[i - 1]) << 1
          if (n) {
            a = new s(1 << e)
            var h = 15 - e
            for (i = 0; i < r; ++i)
              if (t[i])
                for (
                  var u = (i << 4) | t[i],
                    c = e - t[i],
                    f = l[t[i] - 1]++ << c,
                    d = f | ((1 << c) - 1);
                  f <= d;
                  ++f
                )
                  a[y[f] >> h] = u
          } else
            for (a = new s(r), i = 0; i < r; ++i)
              t[i] && (a[i] = y[l[t[i] - 1]++] >> (15 - t[i]))
          return a
        },
        x = new i(288)
      for (m = 0; m < 144; ++m) x[m] = 8
      for (m = 144; m < 256; ++m) x[m] = 9
      for (m = 256; m < 280; ++m) x[m] = 7
      for (m = 280; m < 288; ++m) x[m] = 8
      var z = new i(32)
      for (m = 0; m < 32; ++m) z[m] = 5
      var T = b(x, 9, 0),
        M = b(x, 9, 1),
        C = b(z, 5, 0),
        U = b(z, 5, 1),
        L = function (t) {
          for (var e = t[0], n = 1; n < t.length; ++n) t[n] > e && (e = t[n])
          return e
        },
        A = function (t, e, n) {
          var r = (e / 8) | 0
          return ((t[r] | (t[r + 1] << 8)) >> (7 & e)) & n
        },
        k = function (t, e) {
          var n = (e / 8) | 0
          return (t[n] | (t[n + 1] << 8) | (t[n + 2] << 16)) >> (7 & e)
        },
        E = function (t) {
          return ((t + 7) / 8) | 0
        },
        S = function (t, e, n) {
          return (
            (null == e || e < 0) && (e = 0),
            (null == n || n > t.length) && (n = t.length),
            new i(t.subarray(e, n))
          )
        }
      e.FlateErrorCode = {
        UnexpectedEOF: 0,
        InvalidBlockType: 1,
        InvalidLengthLiteral: 2,
        InvalidDistance: 3,
        StreamFinished: 4,
        NoStreamHandler: 5,
        InvalidHeader: 6,
        NoCallback: 7,
        InvalidUTF8: 8,
        ExtraFieldTooLong: 9,
        InvalidDate: 10,
        FilenameTooLong: 11,
        StreamFinishing: 12,
        InvalidZipData: 13,
        UnknownCompressionMethod: 14,
      }
      var D = [
          "unexpected EOF",
          "invalid block type",
          "invalid length/literal",
          "invalid distance",
          "stream finished",
          "no stream handler",
          ,
          "no callback",
          "invalid UTF-8 data",
          "extra field too long",
          "date not in range 1980-2099",
          "filename too long",
          "stream finishing",
          "invalid zip data",
        ],
        I = function (t, e, n) {
          var r = new Error(e || D[t])
          if (
            ((r.code = t),
            Error.captureStackTrace && Error.captureStackTrace(r, I),
            !n)
          )
            throw r
          return r
        },
        Z = function (t, e, n, r) {
          var s = t.length,
            o = r ? r.length : 0
          if (!s || (e.f && !e.l)) return n || new i(0)
          var u = !n,
            c = u || 2 != e.i,
            d = e.i
          u && (n = new i(3 * s))
          var p = function (t) {
              var e = n.length
              if (t > e) {
                var r = new i(Math.max(2 * e, t))
                ;(r.set(n), (n = r))
              }
            },
            v = e.f || 0,
            y = e.p || 0,
            m = e.b || 0,
            w = e.l,
            x = e.d,
            z = e.m,
            T = e.n,
            C = 8 * s
          do {
            if (!w) {
              v = A(t, y, 1)
              var D = A(t, y + 1, 3)
              if (((y += 3), !D)) {
                var Z = t[(_ = E(y) + 4) - 4] | (t[_ - 3] << 8),
                  O = _ + Z
                if (O > s) {
                  d && I(0)
                  break
                }
                ;(c && p(m + Z),
                  n.set(t.subarray(_, O), m),
                  (e.b = m += Z),
                  (e.p = y = 8 * O),
                  (e.f = v))
                continue
              }
              if (1 == D) ((w = M), (x = U), (z = 9), (T = 5))
              else if (2 == D) {
                var R = A(t, y, 31) + 257,
                  $ = A(t, y + 10, 15) + 4,
                  P = R + A(t, y + 5, 31) + 1
                y += 14
                for (var F = new i(P), H = new i(19), B = 0; B < $; ++B)
                  H[h[B]] = A(t, y + 3 * B, 7)
                y += 3 * $
                var j = L(H),
                  K = (1 << j) - 1,
                  W = b(H, j, 1)
                for (B = 0; B < P; ) {
                  var _,
                    G = W[A(t, y, K)]
                  if (((y += 15 & G), (_ = G >> 4) < 16)) F[B++] = _
                  else {
                    var q = 0,
                      N = 0
                    for (
                      16 == _
                        ? ((N = 3 + A(t, y, 3)), (y += 2), (q = F[B - 1]))
                        : 17 == _
                          ? ((N = 3 + A(t, y, 7)), (y += 3))
                          : 18 == _ && ((N = 11 + A(t, y, 127)), (y += 7));
                      N--;
                    )
                      F[B++] = q
                  }
                }
                var V = F.subarray(0, R),
                  J = F.subarray(R)
                ;((z = L(V)), (T = L(J)), (w = b(V, z, 1)), (x = b(J, T, 1)))
              } else I(1)
              if (y > C) {
                d && I(0)
                break
              }
            }
            c && p(m + 131072)
            for (var Y = (1 << z) - 1, Q = (1 << T) - 1, X = y; ; X = y) {
              var tt = (q = w[k(t, y) & Y]) >> 4
              if ((y += 15 & q) > C) {
                d && I(0)
                break
              }
              if ((q || I(2), tt < 256)) n[m++] = tt
              else {
                if (256 == tt) {
                  ;((X = y), (w = null))
                  break
                }
                var et = tt - 254
                if (tt > 264) {
                  var nt = a[(B = tt - 257)]
                  ;((et = A(t, y, (1 << nt) - 1) + f[B]), (y += nt))
                }
                var rt = x[k(t, y) & Q],
                  it = rt >> 4
                if (
                  (rt || I(3),
                  (y += 15 & rt),
                  (J = g[it]),
                  it > 3 &&
                    ((nt = l[it]), (J += k(t, y) & ((1 << nt) - 1)), (y += nt)),
                  y > C)
                ) {
                  d && I(0)
                  break
                }
                c && p(m + 131072)
                var st = m + et
                if (m < J) {
                  var ot = o - J,
                    at = Math.min(J, st)
                  for (ot + m < 0 && I(3); m < at; ++m) n[m] = r[ot + m]
                }
                for (; m < st; ++m) n[m] = n[m - J]
              }
            }
            ;((e.l = w),
              (e.p = X),
              (e.b = m),
              (e.f = v),
              w && ((v = 1), (e.m = z), (e.d = x), (e.n = T)))
          } while (!v)
          return m != n.length && u ? S(n, 0, m) : n.subarray(0, m)
        },
        O = function (t, e, n) {
          n <<= 7 & e
          var r = (e / 8) | 0
          ;((t[r] |= n), (t[r + 1] |= n >> 8))
        },
        R = function (t, e, n) {
          n <<= 7 & e
          var r = (e / 8) | 0
          ;((t[r] |= n), (t[r + 1] |= n >> 8), (t[r + 2] |= n >> 16))
        },
        $ = function (t, e) {
          for (var n = [], r = 0; r < t.length; ++r)
            t[r] && n.push({ s: r, f: t[r] })
          var o = n.length,
            a = n.slice()
          if (!o) return { t: W, l: 0 }
          if (1 == o) {
            var l = new i(n[0].s + 1)
            return ((l[n[0].s] = 1), { t: l, l: 1 })
          }
          ;(n.sort(function (t, e) {
            return t.f - e.f
          }),
            n.push({ s: -1, f: 25001 }))
          var h = n[0],
            u = n[1],
            c = 0,
            f = 1,
            d = 2
          for (n[0] = { s: -1, f: h.f + u.f, l: h, r: u }; f != o - 1; )
            ((h = n[n[c].f < n[d].f ? c++ : d++]),
              (u = n[c != f && n[c].f < n[d].f ? c++ : d++]),
              (n[f++] = { s: -1, f: h.f + u.f, l: h, r: u }))
          var p = a[0].s
          for (r = 1; r < o; ++r) a[r].s > p && (p = a[r].s)
          var g = new s(p + 1),
            v = P(n[f - 1], g, 0)
          if (v > e) {
            r = 0
            var y = 0,
              m = v - e,
              w = 1 << m
            for (
              a.sort(function (t, e) {
                return g[e.s] - g[t.s] || t.f - e.f
              });
              r < o;
              ++r
            ) {
              var b = a[r].s
              if (!(g[b] > e)) break
              ;((y += w - (1 << (v - g[b]))), (g[b] = e))
            }
            for (y >>= m; y > 0; ) {
              var x = a[r].s
              g[x] < e ? (y -= 1 << (e - g[x]++ - 1)) : ++r
            }
            for (; r >= 0 && y; --r) {
              var z = a[r].s
              g[z] == e && (--g[z], ++y)
            }
            v = e
          }
          return { t: new i(g), l: v }
        },
        P = function (t, e, n) {
          return -1 == t.s
            ? Math.max(P(t.l, e, n + 1), P(t.r, e, n + 1))
            : (e[t.s] = n)
        },
        F = function (t) {
          for (var e = t.length; e && !t[--e]; );
          for (
            var n = new s(++e),
              r = 0,
              i = t[0],
              o = 1,
              a = function (t) {
                n[r++] = t
              },
              l = 1;
            l <= e;
            ++l
          )
            if (t[l] == i && l != e) ++o
            else {
              if (!i && o > 2) {
                for (; o > 138; o -= 138) a(32754)
                o > 2 &&
                  (a(o > 10 ? ((o - 11) << 5) | 28690 : ((o - 3) << 5) | 12305),
                  (o = 0))
              } else if (o > 3) {
                for (a(i), --o; o > 6; o -= 6) a(8304)
                o > 2 && (a(((o - 3) << 5) | 8208), (o = 0))
              }
              for (; o--; ) a(i)
              ;((o = 1), (i = t[l]))
            }
          return { c: n.subarray(0, r), n: e }
        },
        H = function (t, e) {
          for (var n = 0, r = 0; r < e.length; ++r) n += t[r] * e[r]
          return n
        },
        B = function (t, e, n) {
          var r = n.length,
            i = E(e + 2)
          ;((t[i] = 255 & r),
            (t[i + 1] = r >> 8),
            (t[i + 2] = 255 ^ t[i]),
            (t[i + 3] = 255 ^ t[i + 1]))
          for (var s = 0; s < r; ++s) t[i + s + 4] = n[s]
          return 8 * (i + 4 + r)
        },
        j = function (t, e, n, r, i, o, u, c, f, d, p) {
          ;(O(e, p++, n), ++i[256])
          for (
            var g = $(i, 15),
              v = g.t,
              y = g.l,
              m = $(o, 15),
              w = m.t,
              M = m.l,
              U = F(v),
              L = U.c,
              A = U.n,
              k = F(w),
              E = k.c,
              S = k.n,
              D = new s(19),
              I = 0;
            I < L.length;
            ++I
          )
            ++D[31 & L[I]]
          for (I = 0; I < E.length; ++I) ++D[31 & E[I]]
          for (
            var Z = $(D, 7), P = Z.t, j = Z.l, K = 19;
            K > 4 && !P[h[K - 1]];
            --K
          );
          var W,
            _,
            G,
            q,
            N = (d + 5) << 3,
            V = H(i, x) + H(o, z) + u,
            J =
              H(i, v) +
              H(o, w) +
              u +
              14 +
              3 * K +
              H(D, P) +
              2 * D[16] +
              3 * D[17] +
              7 * D[18]
          if (f >= 0 && N <= V && N <= J) return B(e, p, t.subarray(f, f + d))
          if ((O(e, p, 1 + (J < V)), (p += 2), J < V)) {
            ;((W = b(v, y, 0)), (_ = v), (G = b(w, M, 0)), (q = w))
            var Y = b(P, j, 0)
            for (
              O(e, p, A - 257),
                O(e, p + 5, S - 1),
                O(e, p + 10, K - 4),
                p += 14,
                I = 0;
              I < K;
              ++I
            )
              O(e, p + 3 * I, P[h[I]])
            p += 3 * K
            for (var Q = [L, E], X = 0; X < 2; ++X) {
              var tt = Q[X]
              for (I = 0; I < tt.length; ++I) {
                var et = 31 & tt[I]
                ;(O(e, p, Y[et]),
                  (p += P[et]),
                  et > 15 && (O(e, p, (tt[I] >> 5) & 127), (p += tt[I] >> 12)))
              }
            }
          } else ((W = T), (_ = x), (G = C), (q = z))
          for (I = 0; I < c; ++I) {
            var nt = r[I]
            if (nt > 255) {
              ;(R(e, p, W[257 + (et = (nt >> 18) & 31)]),
                (p += _[et + 257]),
                et > 7 && (O(e, p, (nt >> 23) & 31), (p += a[et])))
              var rt = 31 & nt
              ;(R(e, p, G[rt]),
                (p += q[rt]),
                rt > 3 && (R(e, p, (nt >> 5) & 8191), (p += l[rt])))
            } else (R(e, p, W[nt]), (p += _[nt]))
          }
          return (R(e, p, W[256]), p + _[256])
        },
        K = new o([
          65540, 131080, 131088, 131104, 262176, 1048704, 1048832, 2114560,
          2117632,
        ]),
        W = new i(0),
        _ = function (t, e, n, r, h, u) {
          var c = u.z || t.length,
            f = new i(r + c + 5 * (1 + Math.ceil(c / 7e3)) + h),
            p = f.subarray(r, f.length - h),
            g = u.l,
            y = 7 & (u.r || 0)
          if (e) {
            y && (p[0] = u.r >> 3)
            for (
              var m = K[e - 1],
                w = m >> 13,
                b = 8191 & m,
                x = (1 << n) - 1,
                z = u.p || new s(32768),
                T = u.h || new s(x + 1),
                M = Math.ceil(n / 3),
                C = 2 * M,
                U = function (e) {
                  return (t[e] ^ (t[e + 1] << M) ^ (t[e + 2] << C)) & x
                },
                L = new o(25e3),
                A = new s(288),
                k = new s(32),
                D = 0,
                I = 0,
                Z = u.i || 0,
                O = 0,
                R = u.w || 0,
                $ = 0;
              Z + 2 < c;
              ++Z
            ) {
              var P = U(Z),
                F = 32767 & Z,
                H = T[P]
              if (((z[F] = H), (T[P] = F), R <= Z)) {
                var W = c - Z
                if ((D > 7e3 || O > 24576) && (W > 423 || !g)) {
                  ;((y = j(t, p, 0, L, A, k, I, O, $, Z - $, y)),
                    (O = D = I = 0),
                    ($ = Z))
                  for (var _ = 0; _ < 286; ++_) A[_] = 0
                  for (_ = 0; _ < 30; ++_) k[_] = 0
                }
                var G = 2,
                  q = 0,
                  N = b,
                  V = (F - H) & 32767
                if (W > 2 && P == U(Z - V))
                  for (
                    var J = Math.min(w, W) - 1,
                      Y = Math.min(32767, Z),
                      Q = Math.min(258, W);
                    V <= Y && --N && F != H;
                  ) {
                    if (t[Z + G] == t[Z + G - V]) {
                      for (var X = 0; X < Q && t[Z + X] == t[Z + X - V]; ++X);
                      if (X > G) {
                        if (((G = X), (q = V), X > J)) break
                        var tt = Math.min(V, X - 2),
                          et = 0
                        for (_ = 0; _ < tt; ++_) {
                          var nt = (Z - V + _) & 32767,
                            rt = (nt - z[nt]) & 32767
                          rt > et && ((et = rt), (H = nt))
                        }
                      }
                    }
                    V += ((F = H) - (H = z[F])) & 32767
                  }
                if (q) {
                  L[O++] = 268435456 | (d[G] << 18) | v[q]
                  var it = 31 & d[G],
                    st = 31 & v[q]
                  ;((I += a[it] + l[st]),
                    ++A[257 + it],
                    ++k[st],
                    (R = Z + G),
                    ++D)
                } else ((L[O++] = t[Z]), ++A[t[Z]])
              }
            }
            for (Z = Math.max(Z, R); Z < c; ++Z) ((L[O++] = t[Z]), ++A[t[Z]])
            ;((y = j(t, p, g, L, A, k, I, O, $, Z - $, y)),
              g ||
                ((u.r = (7 & y) | (p[(y / 8) | 0] << 3)),
                (y -= 7),
                (u.h = T),
                (u.p = z),
                (u.i = Z),
                (u.w = R)))
          } else {
            for (Z = u.w || 0; Z < c + g; Z += 65535) {
              var ot = Z + 65535
              ;(ot >= c && ((p[(y / 8) | 0] = g), (ot = c)),
                (y = B(p, y + 1, t.subarray(Z, ot))))
            }
            u.i = c
          }
          return S(f, 0, r + E(y) + h)
        },
        G = (function () {
          for (var t = new Int32Array(256), e = 0; e < 256; ++e) {
            for (var n = e, r = 9; --r; ) n = (1 & n && -306674912) ^ (n >>> 1)
            t[e] = n
          }
          return t
        })(),
        q = function () {
          var t = -1
          return {
            p: function (e) {
              for (var n = t, r = 0; r < e.length; ++r)
                n = G[(255 & n) ^ e[r]] ^ (n >>> 8)
              t = n
            },
            d: function () {
              return ~t
            },
          }
        },
        N = function () {
          var t = 1,
            e = 0
          return {
            p: function (n) {
              for (var r = t, i = e, s = 0 | n.length, o = 0; o != s; ) {
                for (var a = Math.min(o + 2655, s); o < a; ++o) i += r += n[o]
                ;((r = (65535 & r) + 15 * (r >> 16)),
                  (i = (65535 & i) + 15 * (i >> 16)))
              }
              ;((t = r), (e = i))
            },
            d: function () {
              return (
                ((255 & (t %= 65521)) << 24) |
                ((65280 & t) << 8) |
                ((255 & (e %= 65521)) << 8) |
                (e >> 8)
              )
            },
          }
        },
        V = function (t, e, n, r, s) {
          if (!s && ((s = { l: 1 }), e.dictionary)) {
            var o = e.dictionary.subarray(-32768),
              a = new i(o.length + t.length)
            ;(a.set(o), a.set(t, o.length), (t = a), (s.w = o.length))
          }
          return _(
            t,
            null == e.level ? 6 : e.level,
            null == e.mem
              ? s.l
                ? Math.ceil(1.5 * Math.max(8, Math.min(13, Math.log(t.length))))
                : 20
              : 12 + e.mem,
            n,
            r,
            s,
          )
        },
        J = function (t, e) {
          var n = {}
          for (var r in t) n[r] = t[r]
          for (var r in e) n[r] = e[r]
          return n
        },
        Y = function (t, e, n) {
          for (
            var r = t(),
              i = t.toString(),
              s = i
                .slice(i.indexOf("[") + 1, i.lastIndexOf("]"))
                .replace(/\s+/g, "")
                .split(","),
              o = 0;
            o < r.length;
            ++o
          ) {
            var a = r[o],
              l = s[o]
            if ("function" == typeof a) {
              e += ";" + l + "="
              var h = a.toString()
              if (a.prototype)
                if (-1 != h.indexOf("[native code]")) {
                  var u = h.indexOf(" ", 8) + 1
                  e += h.slice(u, h.indexOf("(", u))
                } else
                  for (var c in ((e += h), a.prototype))
                    e +=
                      ";" +
                      l +
                      ".prototype." +
                      c +
                      "=" +
                      a.prototype[c].toString()
              else e += h
            } else n[l] = a
          }
          return e
        },
        Q = [],
        X = function (t, e, n, i) {
          if (!Q[n]) {
            for (var s = "", o = {}, a = t.length - 1, l = 0; l < a; ++l)
              s = Y(t[l], s, o)
            Q[n] = { c: Y(t[a], s, o), e: o }
          }
          var h = J({}, Q[n].e)
          return r(
            Q[n].c +
              ";onmessage=function(e){for(var k in e.data)self[k]=e.data[k];onmessage=" +
              e.toString() +
              "}",
            n,
            h,
            (function (t) {
              var e = []
              for (var n in t)
                t[n].buffer &&
                  e.push((t[n] = new t[n].constructor(t[n])).buffer)
              return e
            })(h),
            i,
          )
        },
        tt = function () {
          return [
            i,
            s,
            o,
            a,
            l,
            h,
            f,
            g,
            M,
            U,
            y,
            D,
            b,
            L,
            A,
            k,
            E,
            S,
            I,
            Z,
            kt,
            ot,
            at,
          ]
        },
        et = function () {
          return [
            i,
            s,
            o,
            a,
            l,
            h,
            d,
            v,
            T,
            x,
            C,
            z,
            y,
            K,
            W,
            b,
            O,
            R,
            $,
            P,
            F,
            H,
            B,
            j,
            E,
            S,
            _,
            V,
            Ct,
            ot,
          ]
        },
        nt = function () {
          return [gt, mt, pt, q, G]
        },
        rt = function () {
          return [vt, yt]
        },
        it = function () {
          return [wt, pt, N]
        },
        st = function () {
          return [bt]
        },
        ot = function (t) {
          return postMessage(t, [t.buffer])
        },
        at = function (t) {
          return t && { out: t.size && new i(t.size), dictionary: t.dictionary }
        },
        lt = function (t, e, n, r, i, s) {
          var o = X(n, r, i, function (t, e) {
            ;(o.terminate(), s(t, e))
          })
          return (
            o.postMessage([t, e], e.consume ? [t.buffer] : []),
            function () {
              o.terminate()
            }
          )
        },
        ht = function (t) {
          return (
            (t.ondata = function (t, e) {
              return postMessage([t, e], [t.buffer])
            }),
            function (e) {
              e.data[0]
                ? (t.push(e.data[0], e.data[1]),
                  postMessage([e.data[0].length]))
                : t.flush(e.data[1])
            }
          )
        },
        ut = function (t, e, n, r, i, s, o) {
          var a,
            l = X(t, r, i, function (t, n) {
              t
                ? (l.terminate(), e.ondata.call(e, t))
                : Array.isArray(n)
                  ? 1 == n.length
                    ? ((e.queuedSize -= n[0]), e.ondrain && e.ondrain(n[0]))
                    : (n[1] && l.terminate(), e.ondata.call(e, t, n[0], n[1]))
                  : o(n)
            })
          ;(l.postMessage(n),
            (e.queuedSize = 0),
            (e.push = function (t, n) {
              ;(e.ondata || I(5),
                a && e.ondata(I(4, 0, 1), null, !!n),
                (e.queuedSize += t.length),
                l.postMessage(
                  [t, (a = n)],
                  t.buffer instanceof ArrayBuffer ? [t.buffer] : [],
                ))
            }),
            (e.terminate = function () {
              l.terminate()
            }),
            s &&
              (e.flush = function (t) {
                l.postMessage([0, t])
              }))
        },
        ct = function (t, e) {
          return t[e] | (t[e + 1] << 8)
        },
        ft = function (t, e) {
          return (
            (t[e] | (t[e + 1] << 8) | (t[e + 2] << 16) | (t[e + 3] << 24)) >>> 0
          )
        },
        dt = function (t, e) {
          return ft(t, e) + 4294967296 * ft(t, e + 4)
        },
        pt = function (t, e, n) {
          for (; n; ++e) ((t[e] = n), (n >>>= 8))
        },
        gt = function (t, e) {
          var n = e.filename
          if (
            ((t[0] = 31),
            (t[1] = 139),
            (t[2] = 8),
            (t[8] = e.level < 2 ? 4 : 9 == e.level ? 2 : 0),
            (t[9] = 3),
            0 != e.mtime &&
              pt(t, 4, Math.floor(new Date(e.mtime || Date.now()) / 1e3)),
            n)
          ) {
            t[3] = 8
            for (var r = 0; r <= n.length; ++r) t[r + 10] = n.charCodeAt(r)
          }
        },
        vt = function (t) {
          ;(31 == t[0] && 139 == t[1] && 8 == t[2]) || I(6, "invalid gzip data")
          var e = t[3],
            n = 10
          4 & e && (n += 2 + (t[10] | (t[11] << 8)))
          for (var r = ((e >> 3) & 1) + ((e >> 4) & 1); r > 0; r -= !t[n++]);
          return n + (2 & e)
        },
        yt = function (t) {
          var e = t.length
          return (
            (t[e - 4] |
              (t[e - 3] << 8) |
              (t[e - 2] << 16) |
              (t[e - 1] << 24)) >>>
            0
          )
        },
        mt = function (t) {
          return 10 + (t.filename ? t.filename.length + 1 : 0)
        },
        wt = function (t, e) {
          var n = e.level,
            r = 0 == n ? 0 : n < 6 ? 1 : 9 == n ? 3 : 2
          if (
            ((t[0] = 120),
            (t[1] = (r << 6) | (e.dictionary && 32)),
            (t[1] |= 31 - (((t[0] << 8) | t[1]) % 31)),
            e.dictionary)
          ) {
            var i = N()
            ;(i.p(e.dictionary), pt(t, 2, i.d()))
          }
        },
        bt = function (t, e) {
          return (
            (8 != (15 & t[0]) || t[0] >> 4 > 7 || ((t[0] << 8) | t[1]) % 31) &&
              I(6, "invalid zlib data"),
            ((t[1] >> 5) & 1) == +!e &&
              I(
                6,
                "invalid zlib data: " +
                  (32 & t[1] ? "need" : "unexpected") +
                  " dictionary",
              ),
            2 + ((t[1] >> 3) & 4)
          )
        }
      function xt(t, e) {
        return (
          "function" == typeof t && ((e = t), (t = {})),
          (this.ondata = e),
          t
        )
      }
      var zt = (function () {
        function t(t, e) {
          if (
            ("function" == typeof t && ((e = t), (t = {})),
            (this.ondata = e),
            (this.o = t || {}),
            (this.s = { l: 0, i: 32768, w: 32768, z: 32768 }),
            (this.b = new i(98304)),
            this.o.dictionary)
          ) {
            var n = this.o.dictionary.subarray(-32768)
            ;(this.b.set(n, 32768 - n.length), (this.s.i = 32768 - n.length))
          }
        }
        return (
          (t.prototype.p = function (t, e) {
            this.ondata(V(t, this.o, 0, 0, this.s), e)
          }),
          (t.prototype.push = function (t, e) {
            ;(this.ondata || I(5), this.s.l && I(4))
            var n = t.length + this.s.z
            if (n > this.b.length) {
              if (n > 2 * this.b.length - 32768) {
                var r = new i(-32768 & n)
                ;(r.set(this.b.subarray(0, this.s.z)), (this.b = r))
              }
              var s = this.b.length - this.s.z
              ;(this.b.set(t.subarray(0, s), this.s.z),
                (this.s.z = this.b.length),
                this.p(this.b, !1),
                this.b.set(this.b.subarray(-32768)),
                this.b.set(t.subarray(s), 32768),
                (this.s.z = t.length - s + 32768),
                (this.s.i = 32766),
                (this.s.w = 32768))
            } else (this.b.set(t, this.s.z), (this.s.z += t.length))
            ;((this.s.l = 1 & e),
              (this.s.z > this.s.w + 8191 || e) &&
                (this.p(this.b, e || !1),
                (this.s.w = this.s.i),
                (this.s.i -= 2)),
              e && ((this.s = this.o = {}), (this.b = W)))
          }),
          (t.prototype.flush = function (t) {
            if (
              (this.ondata || I(5),
              this.s.l && I(4),
              this.p(this.b, !1),
              (this.s.w = this.s.i),
              (this.s.i -= 2),
              t)
            ) {
              var e = new i(6)
              e[0] = this.s.r >> 3
              var n = B(e, this.s.r, W)
              ;((this.s.r = 0), this.ondata(e.subarray(0, n >> 3), !1))
            }
          }),
          t
        )
      })()
      e.Deflate = zt
      var Tt = (function () {
        return function (t, e) {
          ut(
            [
              et,
              function () {
                return [ht, zt]
              },
            ],
            this,
            xt.call(this, t, e),
            function (t) {
              var e = new zt(t.data)
              onmessage = ht(e)
            },
            6,
            1,
          )
        }
      })()
      function Mt(t, e, n) {
        return (
          n || ((n = e), (e = {})),
          "function" != typeof n && I(7),
          lt(
            t,
            e,
            [et],
            function (t) {
              return ot(Ct(t.data[0], t.data[1]))
            },
            0,
            n,
          )
        )
      }
      function Ct(t, e) {
        return V(t, e || {}, 0, 0)
      }
      e.AsyncDeflate = Tt
      var Ut = (function () {
        function t(t, e) {
          ;("function" == typeof t && ((e = t), (t = {})), (this.ondata = e))
          var n = t && t.dictionary && t.dictionary.subarray(-32768)
          ;((this.s = { i: 0, b: n ? n.length : 0 }),
            (this.o = new i(32768)),
            (this.p = new i(0)),
            n && this.o.set(n))
        }
        return (
          (t.prototype.e = function (t) {
            if ((this.ondata || I(5), this.d && I(4), this.p.length)) {
              if (t.length) {
                var e = new i(this.p.length + t.length)
                ;(e.set(this.p), e.set(t, this.p.length), (this.p = e))
              }
            } else this.p = t
          }),
          (t.prototype.c = function (t) {
            this.s.i = +(this.d = t || !1)
            var e = this.s.b,
              n = Z(this.p, this.s, this.o)
            ;(this.ondata(S(n, e, this.s.b), this.d),
              (this.o = S(n, this.s.b - 32768)),
              (this.s.b = this.o.length),
              (this.p = S(this.p, (this.s.p / 8) | 0)),
              (this.s.p &= 7))
          }),
          (t.prototype.push = function (t, e) {
            ;(this.e(t), this.c(e))
          }),
          t
        )
      })()
      e.Inflate = Ut
      var Lt = (function () {
        return function (t, e) {
          ut(
            [
              tt,
              function () {
                return [ht, Ut]
              },
            ],
            this,
            xt.call(this, t, e),
            function (t) {
              var e = new Ut(t.data)
              onmessage = ht(e)
            },
            7,
            0,
          )
        }
      })()
      function At(t, e, n) {
        return (
          n || ((n = e), (e = {})),
          "function" != typeof n && I(7),
          lt(
            t,
            e,
            [tt],
            function (t) {
              return ot(kt(t.data[0], at(t.data[1])))
            },
            1,
            n,
          )
        )
      }
      function kt(t, e) {
        return Z(t, { i: 2 }, e && e.out, e && e.dictionary)
      }
      e.AsyncInflate = Lt
      var Et = (function () {
        function t(t, e) {
          ;((this.c = q()), (this.l = 0), (this.v = 1), zt.call(this, t, e))
        }
        return (
          (t.prototype.push = function (t, e) {
            ;(this.c.p(t),
              (this.l += t.length),
              zt.prototype.push.call(this, t, e))
          }),
          (t.prototype.p = function (t, e) {
            var n = V(t, this.o, this.v && mt(this.o), e && 8, this.s)
            ;(this.v && (gt(n, this.o), (this.v = 0)),
              e &&
                (pt(n, n.length - 8, this.c.d()), pt(n, n.length - 4, this.l)),
              this.ondata(n, e))
          }),
          (t.prototype.flush = function (t) {
            zt.prototype.flush.call(this, t)
          }),
          t
        )
      })()
      ;((e.Gzip = Et), (e.Compress = Et))
      var St = (function () {
        return function (t, e) {
          ut(
            [
              et,
              nt,
              function () {
                return [ht, zt, Et]
              },
            ],
            this,
            xt.call(this, t, e),
            function (t) {
              var e = new Et(t.data)
              onmessage = ht(e)
            },
            8,
            1,
          )
        }
      })()
      function Dt(t, e, n) {
        return (
          n || ((n = e), (e = {})),
          "function" != typeof n && I(7),
          lt(
            t,
            e,
            [
              et,
              nt,
              function () {
                return [It]
              },
            ],
            function (t) {
              return ot(It(t.data[0], t.data[1]))
            },
            2,
            n,
          )
        )
      }
      function It(t, e) {
        e || (e = {})
        var n = q(),
          r = t.length
        n.p(t)
        var i = V(t, e, mt(e), 8),
          s = i.length
        return (gt(i, e), pt(i, s - 8, n.d()), pt(i, s - 4, r), i)
      }
      ;((e.AsyncGzip = St), (e.AsyncCompress = St))
      var Zt = (function () {
        function t(t, e) {
          ;((this.v = 1), (this.r = 0), Ut.call(this, t, e))
        }
        return (
          (t.prototype.push = function (t, e) {
            if ((Ut.prototype.e.call(this, t), (this.r += t.length), this.v)) {
              var n = this.p.subarray(this.v - 1),
                r = n.length > 3 ? vt(n) : 4
              if (r > n.length) {
                if (!e) return
              } else
                this.v > 1 && this.onmember && this.onmember(this.r - n.length)
              ;((this.p = n.subarray(r)), (this.v = 0))
            }
            ;(Ut.prototype.c.call(this, 0),
              this.s.f && !this.s.l
                ? ((this.v = E(this.s.p) + 9),
                  (this.s = { i: 0 }),
                  (this.o = new i(0)),
                  this.push(new i(0), e))
                : e && Ut.prototype.c.call(this, e))
          }),
          t
        )
      })()
      e.Gunzip = Zt
      var Ot = (function () {
        return function (t, e) {
          var n = this
          ut(
            [
              tt,
              rt,
              function () {
                return [ht, Ut, Zt]
              },
            ],
            this,
            xt.call(this, t, e),
            function (t) {
              var e = new Zt(t.data)
              ;((e.onmember = function (t) {
                return postMessage(t)
              }),
                (onmessage = ht(e)))
            },
            9,
            0,
            function (t) {
              return n.onmember && n.onmember(t)
            },
          )
        }
      })()
      function Rt(t, e, n) {
        return (
          n || ((n = e), (e = {})),
          "function" != typeof n && I(7),
          lt(
            t,
            e,
            [
              tt,
              rt,
              function () {
                return [$t]
              },
            ],
            function (t) {
              return ot($t(t.data[0], t.data[1]))
            },
            3,
            n,
          )
        )
      }
      function $t(t, e) {
        var n = vt(t)
        return (
          n + 8 > t.length && I(6, "invalid gzip data"),
          Z(
            t.subarray(n, -8),
            { i: 2 },
            (e && e.out) || new i(yt(t)),
            e && e.dictionary,
          )
        )
      }
      e.AsyncGunzip = Ot
      var Pt = (function () {
        function t(t, e) {
          ;((this.c = N()), (this.v = 1), zt.call(this, t, e))
        }
        return (
          (t.prototype.push = function (t, e) {
            ;(this.c.p(t), zt.prototype.push.call(this, t, e))
          }),
          (t.prototype.p = function (t, e) {
            var n = V(
              t,
              this.o,
              this.v && (this.o.dictionary ? 6 : 2),
              e && 4,
              this.s,
            )
            ;(this.v && (wt(n, this.o), (this.v = 0)),
              e && pt(n, n.length - 4, this.c.d()),
              this.ondata(n, e))
          }),
          (t.prototype.flush = function (t) {
            zt.prototype.flush.call(this, t)
          }),
          t
        )
      })()
      e.Zlib = Pt
      var Ft = (function () {
        return function (t, e) {
          ut(
            [
              et,
              it,
              function () {
                return [ht, zt, Pt]
              },
            ],
            this,
            xt.call(this, t, e),
            function (t) {
              var e = new Pt(t.data)
              onmessage = ht(e)
            },
            10,
            1,
          )
        }
      })()
      function Ht(t, e) {
        e || (e = {})
        var n = N()
        n.p(t)
        var r = V(t, e, e.dictionary ? 6 : 2, 4)
        return (wt(r, e), pt(r, r.length - 4, n.d()), r)
      }
      e.AsyncZlib = Ft
      var Bt = (function () {
        function t(t, e) {
          ;(Ut.call(this, t, e), (this.v = t && t.dictionary ? 2 : 1))
        }
        return (
          (t.prototype.push = function (t, e) {
            if ((Ut.prototype.e.call(this, t), this.v)) {
              if (this.p.length < 6 && !e) return
              ;((this.p = this.p.subarray(bt(this.p, this.v - 1))),
                (this.v = 0))
            }
            ;(e &&
              (this.p.length < 4 && I(6, "invalid zlib data"),
              (this.p = this.p.subarray(0, -4))),
              Ut.prototype.c.call(this, e))
          }),
          t
        )
      })()
      e.Unzlib = Bt
      var jt = (function () {
        return function (t, e) {
          ut(
            [
              tt,
              st,
              function () {
                return [ht, Ut, Bt]
              },
            ],
            this,
            xt.call(this, t, e),
            function (t) {
              var e = new Bt(t.data)
              onmessage = ht(e)
            },
            11,
            0,
          )
        }
      })()
      function Kt(t, e, n) {
        return (
          n || ((n = e), (e = {})),
          "function" != typeof n && I(7),
          lt(
            t,
            e,
            [
              tt,
              st,
              function () {
                return [Wt]
              },
            ],
            function (t) {
              return ot(Wt(t.data[0], at(t.data[1])))
            },
            5,
            n,
          )
        )
      }
      function Wt(t, e) {
        return Z(
          t.subarray(bt(t, e && e.dictionary), -4),
          { i: 2 },
          e && e.out,
          e && e.dictionary,
        )
      }
      e.AsyncUnzlib = jt
      var _t = (function () {
        function t(t, e) {
          ;((this.o = xt.call(this, t, e) || {}),
            (this.G = Zt),
            (this.I = Ut),
            (this.Z = Bt))
        }
        return (
          (t.prototype.i = function () {
            var t = this
            this.s.ondata = function (e, n) {
              t.ondata(e, n)
            }
          }),
          (t.prototype.push = function (t, e) {
            if ((this.ondata || I(5), this.s)) this.s.push(t, e)
            else {
              if (this.p && this.p.length) {
                var n = new i(this.p.length + t.length)
                ;(n.set(this.p), n.set(t, this.p.length))
              } else this.p = t
              this.p.length > 2 &&
                ((this.s =
                  31 == this.p[0] && 139 == this.p[1] && 8 == this.p[2]
                    ? new this.G(this.o)
                    : 8 != (15 & this.p[0]) ||
                        this.p[0] >> 4 > 7 ||
                        ((this.p[0] << 8) | this.p[1]) % 31
                      ? new this.I(this.o)
                      : new this.Z(this.o)),
                this.i(),
                this.s.push(this.p, e),
                (this.p = null))
            }
          }),
          t
        )
      })()
      e.Decompress = _t
      var Gt = (function () {
        function t(t, e) {
          ;(_t.call(this, t, e),
            (this.queuedSize = 0),
            (this.G = Ot),
            (this.I = Lt),
            (this.Z = jt))
        }
        return (
          (t.prototype.i = function () {
            var t = this
            ;((this.s.ondata = function (e, n, r) {
              t.ondata(e, n, r)
            }),
              (this.s.ondrain = function (e) {
                ;((t.queuedSize -= e), t.ondrain && t.ondrain(e))
              }))
          }),
          (t.prototype.push = function (t, e) {
            ;((this.queuedSize += t.length), _t.prototype.push.call(this, t, e))
          }),
          t
        )
      })()
      e.AsyncDecompress = Gt
      var qt = function (t, e, n, r) {
          for (var s in t) {
            var o = t[s],
              a = e + s,
              l = r
            ;(Array.isArray(o) && ((l = J(r, o[1])), (o = o[0])),
              ArrayBuffer.isView(o)
                ? (n[a] = [o, l])
                : ((n[(a += "/")] = [new i(0), l]), qt(o, a, n, r)))
          }
        },
        Nt = "undefined" != typeof TextEncoder && new TextEncoder(),
        Vt = "undefined" != typeof TextDecoder && new TextDecoder(),
        Jt = 0
      try {
        ;(Vt.decode(W, { stream: !0 }), (Jt = 1))
      } catch (t) {}
      var Yt = function (t) {
          for (var e = "", n = 0; ; ) {
            var r = t[n++],
              i = (r > 127) + (r > 223) + (r > 239)
            if (n + i > t.length) return { s: e, r: S(t, n - 1) }
            i
              ? 3 == i
                ? ((r =
                    (((15 & r) << 18) |
                      ((63 & t[n++]) << 12) |
                      ((63 & t[n++]) << 6) |
                      (63 & t[n++])) -
                    65536),
                  (e += String.fromCharCode(
                    55296 | (r >> 10),
                    56320 | (1023 & r),
                  )))
                : (e +=
                    1 & i
                      ? String.fromCharCode(((31 & r) << 6) | (63 & t[n++]))
                      : String.fromCharCode(
                          ((15 & r) << 12) |
                            ((63 & t[n++]) << 6) |
                            (63 & t[n++]),
                        ))
              : (e += String.fromCharCode(r))
          }
        },
        Qt = (function () {
          function t(t) {
            ;((this.ondata = t),
              Jt ? (this.t = new TextDecoder()) : (this.p = W))
          }
          return (
            (t.prototype.push = function (t, e) {
              if ((this.ondata || I(5), (e = !!e), this.t))
                return (
                  this.ondata(this.t.decode(t, { stream: !0 }), e),
                  void (e && (this.t.decode().length && I(8), (this.t = null)))
                )
              this.p || I(4)
              var n = new i(this.p.length + t.length)
              ;(n.set(this.p), n.set(t, this.p.length))
              var r = Yt(n),
                s = r.s,
                o = r.r
              ;(e ? (o.length && I(8), (this.p = null)) : (this.p = o),
                this.ondata(s, e))
            }),
            t
          )
        })()
      e.DecodeUTF8 = Qt
      var Xt = (function () {
        function t(t) {
          this.ondata = t
        }
        return (
          (t.prototype.push = function (t, e) {
            ;(this.ondata || I(5),
              this.d && I(4),
              this.ondata(te(t), (this.d = e || !1)))
          }),
          t
        )
      })()
      function te(t, e) {
        if (e) {
          for (var n = new i(t.length), r = 0; r < t.length; ++r)
            n[r] = t.charCodeAt(r)
          return n
        }
        if (Nt) return Nt.encode(t)
        var s = t.length,
          o = new i(t.length + (t.length >> 1)),
          a = 0,
          l = function (t) {
            o[a++] = t
          }
        for (r = 0; r < s; ++r) {
          if (a + 5 > o.length) {
            var h = new i(a + 8 + ((s - r) << 1))
            ;(h.set(o), (o = h))
          }
          var u = t.charCodeAt(r)
          u < 128 || e
            ? l(u)
            : u < 2048
              ? (l(192 | (u >> 6)), l(128 | (63 & u)))
              : u > 55295 && u < 57344
                ? (l(
                    240 |
                      ((u =
                        (65536 + (1047552 & u)) | (1023 & t.charCodeAt(++r))) >>
                        18),
                  ),
                  l(128 | ((u >> 12) & 63)),
                  l(128 | ((u >> 6) & 63)),
                  l(128 | (63 & u)))
                : (l(224 | (u >> 12)),
                  l(128 | ((u >> 6) & 63)),
                  l(128 | (63 & u)))
        }
        return S(o, 0, a)
      }
      function ee(t, e) {
        if (e) {
          for (var n = "", r = 0; r < t.length; r += 16384)
            n += String.fromCharCode.apply(null, t.subarray(r, r + 16384))
          return n
        }
        if (Vt) return Vt.decode(t)
        var i = Yt(t),
          s = i.s
        return ((n = i.r).length && I(8), s)
      }
      e.EncodeUTF8 = Xt
      var ne = function (t) {
          return 1 == t ? 3 : t < 6 ? 2 : 9 == t ? 1 : 0
        },
        re = function (t, e) {
          return e + 30 + ct(t, e + 26) + ct(t, e + 28)
        },
        ie = function (t, e, n) {
          var r = ct(t, e + 28),
            i = ct(t, e + 30),
            s = ee(t.subarray(e + 46, e + 46 + r), !(2048 & ct(t, e + 8))),
            o = e + 46 + r,
            a = se(t, o, i, n, ft(t, e + 20), ft(t, e + 24), ft(t, e + 42)),
            l = a[0],
            h = a[1],
            u = a[2]
          return [ct(t, e + 10), l, h, s, o + i + ct(t, e + 32), u]
        },
        se = function (t, e, n, r, i, s, o) {
          var a = 4294967295 == i,
            l = 4294967295 == s,
            h = 4294967295 == o,
            u = e + n
          if (r && a + l + h) {
            for (; e + 4 < u; e += 4 + ct(t, e + 2))
              if (1 == ct(t, e))
                return [
                  a ? dt(t, e + 4 + 8 * l) : i,
                  l ? dt(t, e + 4) : s,
                  h ? dt(t, e + 4 + 8 * (l + a)) : o,
                  1,
                ]
            r < 2 && I(13)
          }
          return [i, s, o, 0]
        },
        oe = function (t) {
          var e = 0
          if (t)
            for (var n in t) {
              var r = t[n].length
              ;(r > 65535 && I(9), (e += r + 4))
            }
          return e
        },
        ae = function (t, e, n, r, i, s, o, a) {
          var l = r.length,
            h = n.extra,
            u = a && a.length,
            c = oe(h)
          ;(pt(t, e, null != o ? 33639248 : 67324752),
            (e += 4),
            null != o && ((t[e++] = 20), (t[e++] = n.os)),
            (t[e] = 20),
            (e += 2),
            (t[e++] = (n.flag << 1) | (s < 0 && 8)),
            (t[e++] = i && 8),
            (t[e++] = 255 & n.compression),
            (t[e++] = n.compression >> 8))
          var f = new Date(null == n.mtime ? Date.now() : n.mtime),
            d = f.getFullYear() - 1980
          if (
            ((d < 0 || d > 119) && I(10),
            pt(
              t,
              e,
              (d << 25) |
                ((f.getMonth() + 1) << 21) |
                (f.getDate() << 16) |
                (f.getHours() << 11) |
                (f.getMinutes() << 5) |
                (f.getSeconds() >> 1),
            ),
            (e += 4),
            -1 != s &&
              (pt(t, e, n.crc),
              pt(t, e + 4, s < 0 ? -s - 2 : s),
              pt(t, e + 8, n.size)),
            pt(t, e + 12, l),
            pt(t, e + 14, c),
            (e += 16),
            null != o &&
              (pt(t, e, u), pt(t, e + 6, n.attrs), pt(t, e + 10, o), (e += 14)),
            t.set(r, e),
            (e += l),
            c)
          )
            for (var p in h) {
              var g = h[p],
                v = g.length
              ;(pt(t, e, +p), pt(t, e + 2, v), t.set(g, e + 4), (e += 4 + v))
            }
          return (u && (t.set(a, e), (e += u)), e)
        },
        le = function (t, e, n, r, i) {
          ;(pt(t, e, 101010256),
            pt(t, e + 8, n),
            pt(t, e + 10, n),
            pt(t, e + 12, r),
            pt(t, e + 16, i))
        },
        he = (function () {
          function t(t) {
            ;((this.filename = t),
              (this.c = q()),
              (this.size = 0),
              (this.compression = 0))
          }
          return (
            (t.prototype.process = function (t, e) {
              this.ondata(null, t, e)
            }),
            (t.prototype.push = function (t, e) {
              ;(this.ondata || I(5),
                this.c.p(t),
                (this.size += t.length),
                e && (this.crc = this.c.d()),
                this.process(t, e || !1))
            }),
            t
          )
        })()
      e.ZipPassThrough = he
      var ue = (function () {
        function t(t, e) {
          var n = this
          ;(e || (e = {}),
            he.call(this, t),
            (this.d = new zt(e, function (t, e) {
              n.ondata(null, t, e)
            })),
            (this.compression = 8),
            (this.flag = ne(e.level)))
        }
        return (
          (t.prototype.process = function (t, e) {
            try {
              this.d.push(t, e)
            } catch (t) {
              this.ondata(t, null, e)
            }
          }),
          (t.prototype.push = function (t, e) {
            he.prototype.push.call(this, t, e)
          }),
          t
        )
      })()
      e.ZipDeflate = ue
      var ce = (function () {
        function t(t, e) {
          var n = this
          ;(e || (e = {}),
            he.call(this, t),
            (this.d = new Tt(e, function (t, e, r) {
              n.ondata(t, e, r)
            })),
            (this.compression = 8),
            (this.flag = ne(e.level)),
            (this.terminate = this.d.terminate))
        }
        return (
          (t.prototype.process = function (t, e) {
            this.d.push(t, e)
          }),
          (t.prototype.push = function (t, e) {
            he.prototype.push.call(this, t, e)
          }),
          t
        )
      })()
      e.AsyncZipDeflate = ce
      var fe = (function () {
        function t(t) {
          ;((this.ondata = t), (this.u = []), (this.d = 1))
        }
        return (
          (t.prototype.add = function (t) {
            var e = this
            if ((this.ondata || I(5), 2 & this.d))
              this.ondata(I(4 + 8 * (1 & this.d), 0, 1), null, !1)
            else {
              var n = te(t.filename),
                r = n.length,
                s = t.comment,
                o = s && te(s),
                a = r != t.filename.length || (o && s.length != o.length),
                l = r + oe(t.extra) + 30
              r > 65535 && this.ondata(I(11, 0, 1), null, !1)
              var h = new i(l)
              ae(h, 0, t, n, a, -1)
              var u = [h],
                c = function () {
                  for (var t = 0, n = u; t < n.length; t++) {
                    var r = n[t]
                    e.ondata(null, r, !1)
                  }
                  u = []
                },
                f = this.d
              this.d = 0
              var d = this.u.length,
                p = J(t, {
                  f: n,
                  u: a,
                  o,
                  t: function () {
                    t.terminate && t.terminate()
                  },
                  r: function () {
                    if ((c(), f)) {
                      var t = e.u[d + 1]
                      t ? t.r() : (e.d = 1)
                    }
                    f = 1
                  },
                }),
                g = 0
              ;((t.ondata = function (n, r, s) {
                if (n) (e.ondata(n, r, s), e.terminate())
                else if (((g += r.length), u.push(r), s)) {
                  var o = new i(16)
                  ;(pt(o, 0, 134695760),
                    pt(o, 4, t.crc),
                    pt(o, 8, g),
                    pt(o, 12, t.size),
                    u.push(o),
                    (p.c = g),
                    (p.b = l + g + 16),
                    (p.crc = t.crc),
                    (p.size = t.size),
                    f && p.r(),
                    (f = 1))
                } else f && c()
              }),
                this.u.push(p))
            }
          }),
          (t.prototype.end = function () {
            var t = this
            2 & this.d
              ? this.ondata(I(4 + 8 * (1 & this.d), 0, 1), null, !0)
              : (this.d
                  ? this.e()
                  : this.u.push({
                      r: function () {
                        1 & t.d && (t.u.splice(-1, 1), t.e())
                      },
                      t: function () {},
                    }),
                (this.d = 3))
          }),
          (t.prototype.e = function () {
            for (var t = 0, e = 0, n = 0, r = 0, s = this.u; r < s.length; r++)
              n +=
                46 + (h = s[r]).f.length + oe(h.extra) + (h.o ? h.o.length : 0)
            for (var o = new i(n + 22), a = 0, l = this.u; a < l.length; a++) {
              var h = l[a]
              ;(ae(o, t, h, h.f, h.u, -h.c - 2, e, h.o),
                (t += 46 + h.f.length + oe(h.extra) + (h.o ? h.o.length : 0)),
                (e += h.b))
            }
            ;(le(o, t, this.u.length, n, e),
              this.ondata(null, o, !0),
              (this.d = 2))
          }),
          (t.prototype.terminate = function () {
            for (var t = 0, e = this.u; t < e.length; t++) e[t].t()
            this.d = 2
          }),
          t
        )
      })()
      e.Zip = fe
      var de = (function () {
        function t() {}
        return (
          (t.prototype.push = function (t, e) {
            this.ondata(null, t, e)
          }),
          (t.compression = 0),
          t
        )
      })()
      e.UnzipPassThrough = de
      var pe = (function () {
        function t() {
          var t = this
          this.i = new Ut(function (e, n) {
            t.ondata(null, e, n)
          })
        }
        return (
          (t.prototype.push = function (t, e) {
            try {
              this.i.push(t, e)
            } catch (t) {
              this.ondata(t, null, e)
            }
          }),
          (t.compression = 8),
          t
        )
      })()
      e.UnzipInflate = pe
      var ge = (function () {
        function t(t, e) {
          var n = this
          e < 32e4
            ? (this.i = new Ut(function (t, e) {
                n.ondata(null, t, e)
              }))
            : ((this.i = new Lt(function (t, e, r) {
                n.ondata(t, e, r)
              })),
              (this.terminate = this.i.terminate))
        }
        return (
          (t.prototype.push = function (t, e) {
            ;(this.i.terminate && (t = S(t, 0)), this.i.push(t, e))
          }),
          (t.compression = 8),
          t
        )
      })()
      e.AsyncUnzipInflate = ge
      var ve = (function () {
        function t(t) {
          ;((this.onfile = t),
            (this.k = []),
            (this.o = { 0: de }),
            (this.p = W))
        }
        return (
          (t.prototype.push = function (t, e) {
            var n = this
            if ((this.onfile || I(5), this.p || I(4), this.c > 0)) {
              var r = Math.min(this.c, t.length),
                s = t.subarray(0, r)
              if (
                ((this.c -= r),
                this.d ? this.d.push(s, !this.c) : this.k[0].push(s),
                (t = t.subarray(r)).length)
              )
                return this.push(t, e)
            } else {
              var o = 0,
                a = 0,
                l = void 0,
                h = void 0
              this.p.length
                ? t.length
                  ? ((h = new i(this.p.length + t.length)).set(this.p),
                    h.set(t, this.p.length))
                  : (h = this.p)
                : (h = t)
              for (
                var u = h.length,
                  c = this.c,
                  f = c && this.d,
                  d = function () {
                    var t = ft(h, a)
                    if (67324752 == t) {
                      ;((o = 1), (l = a), (p.d = null), (p.c = 0))
                      var e = ct(h, a + 6),
                        r = ct(h, a + 8),
                        i = 2048 & e,
                        s = 8 & e,
                        f = ct(h, a + 26),
                        d = ct(h, a + 28)
                      if (u > a + 30 + f + d) {
                        var g = []
                        ;(p.k.unshift(g), (o = 2))
                        var v,
                          y = ft(h, a + 18),
                          m = ft(h, a + 22),
                          w = ee(h.subarray(a + 30, (a += 30 + f)), !i),
                          b = se(h, a, d, 2, y, m, 0),
                          x = b[0],
                          z = b[1],
                          T = b[3]
                        ;(s && (x = -1 - T), (a += d), (p.c = x))
                        var M = {
                          name: w,
                          compression: r,
                          start: function () {
                            if ((M.ondata || I(5), x)) {
                              var t = n.o[r]
                              ;(t ||
                                M.ondata(
                                  I(14, "unknown compression type " + r, 1),
                                  null,
                                  !1,
                                ),
                                ((v =
                                  x < 0 ? new t(w) : new t(w, x, z)).ondata =
                                  function (t, e, n) {
                                    M.ondata(t, e, n)
                                  }))
                              for (var e = 0, i = g; e < i.length; e++) {
                                var s = i[e]
                                v.push(s, !1)
                              }
                              n.k[0] == g && n.c ? (n.d = v) : v.push(W, !0)
                            } else M.ondata(null, W, !0)
                          },
                          terminate: function () {
                            v && v.terminate && v.terminate()
                          },
                        }
                        ;(x >= 0 && ((M.size = x), (M.originalSize = z)),
                          p.onfile(M))
                      }
                      return "break"
                    }
                    if (c) {
                      if (134695760 == t)
                        return (
                          (l = a += 12 + (-2 == c && 8)),
                          (o = 3),
                          (p.c = 0),
                          "break"
                        )
                      if (33639248 == t)
                        return ((l = a -= 4), (o = 3), (p.c = 0), "break")
                    }
                  },
                  p = this;
                a < u - 4 && "break" !== d();
                ++a
              );
              if (((this.p = W), c < 0)) {
                var g = o
                  ? h.subarray(
                      0,
                      l -
                        12 -
                        (-2 == c && 8) -
                        (134695760 == ft(h, l - 16) && 4),
                    )
                  : h.subarray(0, a)
                f ? f.push(g, !!o) : this.k[+(2 == o)].push(g)
              }
              if (2 & o) return this.push(h.subarray(a), e)
              this.p = h.subarray(a)
            }
            e && (this.c && I(13), (this.p = null))
          }),
          (t.prototype.register = function (t) {
            this.o[t.compression] = t
          }),
          t
        )
      })()
      e.Unzip = ve
      var ye =
        "function" == typeof queueMicrotask
          ? queueMicrotask
          : "function" == typeof setTimeout
            ? setTimeout
            : function (t) {
                t()
              }
    },
    6611: (t, e, n) => {
      "use strict"
      Object.defineProperty(e, "__esModule", { value: !0 })
      var r = Object.defineProperty,
        i = Math.pow,
        s = (t, e) => r(t, "name", { value: e, configurable: !0 }),
        o = (t, e, n) =>
          new Promise((r, i) => {
            var s = t => {
                try {
                  a(n.next(t))
                } catch (t) {
                  i(t)
                }
              },
              o = t => {
                try {
                  a(n.throw(t))
                } catch (t) {
                  i(t)
                }
              },
              a = t =>
                t.done ? r(t.value) : Promise.resolve(t.value).then(s, o)
            a((n = n.apply(t, e)).next())
          }),
        a = n(1689),
        l = s((t, e) => {
          let n = !1,
            r = ""
          return new (L.GridLayer.extend({
            createTile: s((e, i) => {
              let s = document.createElement("img"),
                o = new AbortController(),
                a = o.signal
              return (
                (s.cancel = () => {
                  o.abort()
                }),
                n ||
                  (t.getHeader().then(t => {
                    1 === t.tileType || 6 === t.tileType
                      ? console.error(
                          "Error: archive contains vector tiles, but leafletRasterLayer is for displaying raster tiles. See https://github.com/protomaps/PMTiles/tree/main/js for details.",
                        )
                      : 2 === t.tileType
                        ? (r = "image/png")
                        : 3 === t.tileType
                          ? (r = "image/jpeg")
                          : 4 === t.tileType
                            ? (r = "image/webp")
                            : 5 === t.tileType && (r = "image/avif")
                  }),
                  (n = !0)),
                t
                  .getZxy(e.z, e.x, e.y, a)
                  .then(t => {
                    if (t) {
                      let e = new Blob([t.data], { type: r }),
                        n = window.URL.createObjectURL(e)
                      s.src = n
                    } else s.style.display = "none"
                    ;((s.cancel = void 0), i(void 0, s))
                  })
                  .catch(t => {
                    if ("AbortError" !== t.name) throw t
                  }),
                s
              )
            }, "createTile"),
            _removeTile: s(function (t) {
              let e = this._tiles[t]
              e &&
                (e.el.cancel && e.el.cancel(),
                e.el.src && window.URL.revokeObjectURL(e.el.src),
                (e.el.width = 0),
                (e.el.height = 0),
                (e.el.deleted = !0),
                L.DomUtil.remove(e.el),
                delete this._tiles[t],
                this.fire("tileunload", {
                  tile: e.el,
                  coords: this._keyToTileCoords(t),
                }))
            }, "_removeTile"),
          }))(e)
        }, "leafletRasterLayer"),
        h = s(
          t => (e, n) => {
            if (n instanceof AbortController) return t(e, n)
            let r = new AbortController()
            return (
              t(e, r)
                .then(
                  t => n(void 0, t.data, t.cacheControl || "", t.expires || ""),
                  t => n(t),
                )
                .catch(t => n(t)),
              { cancel: s(() => r.abort(), "cancel") }
            )
          },
          "v3compat",
        ),
        u = class {
          constructor(t) {
            ;((this.tilev4 = s(
              (t, e) =>
                o(this, null, function* () {
                  if ("json" === t.type) {
                    let n = t.url.substr(10),
                      r = this.tiles.get(n)
                    if (
                      (r || ((r = new K(n)), this.tiles.set(n, r)),
                      this.metadata)
                    ) {
                      let n = yield r.getTileJson(t.url)
                      return (e.signal.throwIfAborted(), { data: n })
                    }
                    let i = yield r.getHeader()
                    return (
                      e.signal.throwIfAborted(),
                      (i.minLon >= i.maxLon || i.minLat >= i.maxLat) &&
                        console.error(
                          `Bounds of PMTiles archive ${i.minLon},${i.minLat},${i.maxLon},${i.maxLat} are not valid.`,
                        ),
                      {
                        data: {
                          tiles: [`${t.url}/{z}/{x}/{y}`],
                          minzoom: i.minZoom,
                          maxzoom: i.maxZoom,
                          bounds: [i.minLon, i.minLat, i.maxLon, i.maxLat],
                        },
                      }
                    )
                  }
                  let n = new RegExp(/pmtiles:\/\/(.+)\/(\d+)\/(\d+)\/(\d+)/),
                    r = t.url.match(n)
                  if (!r) throw new Error("Invalid PMTiles protocol URL")
                  let i = r[1],
                    s = this.tiles.get(i)
                  s || ((s = new K(i)), this.tiles.set(i, s))
                  let o = r[2],
                    a = r[3],
                    l = r[4],
                    h = yield null == s
                      ? void 0
                      : s.getZxy(+o, +a, +l, e.signal)
                  if ((e.signal.throwIfAborted(), h))
                    return {
                      data: new Uint8Array(h.data),
                      cacheControl: h.cacheControl,
                      expires: h.expires,
                    }
                  let u = yield s.getHeader()
                  if (1 === u.tileType || 6 === u.tileType) {
                    if (this.errorOnMissingTile)
                      throw new Error("Tile not found.")
                    return { data: new Uint8Array() }
                  }
                  return { data: null }
                }),
              "tilev4",
            )),
              (this.tile = h(this.tilev4)),
              (this.tiles = new Map()),
              (this.metadata = (null == t ? void 0 : t.metadata) || !1),
              (this.errorOnMissingTile =
                (null == t ? void 0 : t.errorOnMissingTile) || !1))
          }
          add(t) {
            this.tiles.set(t.source.getKey(), t)
          }
          get(t) {
            return this.tiles.get(t)
          }
        }
      s(u, "Protocol")
      var c = u
      function f(t, e) {
        return 4294967296 * (e >>> 0) + (t >>> 0)
      }
      function d(t, e) {
        let n = e.buf,
          r = n[e.pos++],
          i = (112 & r) >> 4
        if (
          r < 128 ||
          ((r = n[e.pos++]), (i |= (127 & r) << 3), r < 128) ||
          ((r = n[e.pos++]), (i |= (127 & r) << 10), r < 128) ||
          ((r = n[e.pos++]), (i |= (127 & r) << 17), r < 128) ||
          ((r = n[e.pos++]), (i |= (127 & r) << 24), r < 128) ||
          ((r = n[e.pos++]), (i |= (1 & r) << 31), r < 128)
        )
          return f(t, i)
        throw new Error("Expected varint not more than 10 bytes")
      }
      function p(t) {
        let e = t.buf,
          n = e[t.pos++],
          r = 127 & n
        return n < 128 ||
          ((n = e[t.pos++]), (r |= (127 & n) << 7), n < 128) ||
          ((n = e[t.pos++]), (r |= (127 & n) << 14), n < 128) ||
          ((n = e[t.pos++]), (r |= (127 & n) << 21), n < 128)
          ? r
          : ((n = e[t.pos]), (r |= (15 & n) << 28), d(r, t))
      }
      function g(t, e, n, r, i) {
        return 0 === i ? (0 !== r ? [t - 1 - n, t - 1 - e] : [n, e]) : [e, n]
      }
      function v(t, e, n) {
        if (t > 26)
          throw new Error("Tile zoom level exceeds max safe number limit (26)")
        if (e >= 1 << t || n >= 1 << t)
          throw new Error("tile x/y outside zoom level bounds")
        let r = ((1 << t) * (1 << t) - 1) / 3,
          i = t - 1,
          [s, o] = [e, n]
        for (let t = 1 << i; t > 0; t >>= 1) {
          let e = s & t,
            n = o & t
          ;((r += ((3 * e) ^ n) * (1 << i)), ([s, o] = g(t, s, o, e, n)), i--)
        }
        return r
      }
      function y(t) {
        let e = 3 * t + 1
        return e < 4294967296
          ? 31 - Math.clz32(e)
          : 63 - Math.clz32(e / 4294967296)
      }
      function m(t) {
        let e = y(t) >> 1
        if (e > 26)
          throw new Error("Tile zoom level exceeds max safe number limit (26)")
        let n = t - ((1 << e) * (1 << e) - 1) / 3,
          r = 0,
          i = 0,
          s = 1 << e
        for (let t = 1; t < s; t <<= 1) {
          let e = t & (n / 2),
            s = t & (n ^ e)
          ;(([r, i] = g(t, r, i, e, s)), (n /= 2), (r += e), (i += s))
        }
        return [e, r, i]
      }
      ;(s(f, "toNum"),
        s(d, "readVarintRemainder"),
        s(p, "readVarint"),
        s(g, "rotate"),
        s(v, "zxyToTileId"),
        s(y, "tileIdToZ"),
        s(m, "tileIdToZxy"))
      var w,
        b =
          (((w = b || {})[(w.Unknown = 0)] = "Unknown"),
          (w[(w.None = 1)] = "None"),
          (w[(w.Gzip = 2)] = "Gzip"),
          (w[(w.Brotli = 3)] = "Brotli"),
          (w[(w.Zstd = 4)] = "Zstd"),
          w)
      function x(t, e) {
        return o(this, null, function* () {
          if (1 === e || 0 === e) return t
          if (2 === e) {
            if (void 0 === globalThis.DecompressionStream)
              return a.decompressSync.call(void 0, new Uint8Array(t))
            let e = new Response(t).body
            if (!e) throw new Error("Failed to read response stream")
            let n = e.pipeThrough(new globalThis.DecompressionStream("gzip"))
            return new Response(n).arrayBuffer()
          }
          throw new Error("Compression method not supported")
        })
      }
      s(x, "defaultDecompress")
      var z,
        T =
          (((z = T || {})[(z.Unknown = 0)] = "Unknown"),
          (z[(z.Mvt = 1)] = "Mvt"),
          (z[(z.Png = 2)] = "Png"),
          (z[(z.Jpeg = 3)] = "Jpeg"),
          (z[(z.Webp = 4)] = "Webp"),
          (z[(z.Avif = 5)] = "Avif"),
          (z[(z.Mlt = 6)] = "Mlt"),
          z)
      function M(t) {
        return 1 === t
          ? ".mvt"
          : 2 === t
            ? ".png"
            : 3 === t
              ? ".jpg"
              : 4 === t
                ? ".webp"
                : 5 === t
                  ? ".avif"
                  : 6 === t
                    ? ".mlt"
                    : ""
      }
      function C(t, e) {
        let n = 0,
          r = t.length - 1
        for (; n <= r; ) {
          let i = (r + n) >> 1,
            s = e - t[i].tileId
          if (s > 0) n = i + 1
          else {
            if (!(s < 0)) return t[i]
            r = i - 1
          }
        }
        return r >= 0 &&
          (0 === t[r].runLength || e - t[r].tileId < t[r].runLength)
          ? t[r]
          : null
      }
      ;(s(M, "tileTypeExt"), s(C, "findTile"))
      var U = class {
        constructor(t) {
          this.file = t
        }
        getKey() {
          return this.file.name
        }
        getBytes(t, e) {
          return o(this, null, function* () {
            return { data: yield this.file.slice(t, t + e).arrayBuffer() }
          })
        }
      }
      s(U, "FileSource")
      var A = U,
        k = class {
          constructor(t, e = new Headers(), n = void 0) {
            var r, i
            ;((this.url = t),
              (this.customHeaders = e),
              (this.credentials = n),
              (this.mustReload = !1))
            let s = ""
            "navigator" in globalThis &&
              (s =
                null !=
                (i = null == (r = globalThis.navigator) ? void 0 : r.userAgent)
                  ? i
                  : "")
            let o = s.indexOf("Windows") > -1,
              a = /Chrome|Chromium|Edg|OPR|Brave/.test(s)
            ;((this.chromeWindowsNoCache = !1),
              o && a && (this.chromeWindowsNoCache = !0))
          }
          getKey() {
            return this.url
          }
          setHeaders(t) {
            this.customHeaders = t
          }
          getBytes(t, e, n, r) {
            return o(this, null, function* () {
              let i, s
              n ? (s = n) : ((i = new AbortController()), (s = i.signal))
              let o,
                a = new Headers(this.customHeaders)
              ;(a.set("range", `bytes=${t}-${t + e - 1}`),
                this.mustReload
                  ? (o = "reload")
                  : this.chromeWindowsNoCache && (o = "no-store"))
              let l = yield fetch(this.url, {
                signal: s,
                cache: o,
                headers: a,
                credentials: this.credentials,
              })
              if (0 === t && 416 === l.status) {
                let t = l.headers.get("Content-Range")
                if (!t || !t.startsWith("bytes */"))
                  throw new Error("Missing content-length on 416 response")
                let e = +t.substr(8)
                ;(a.set("range", "bytes=0-" + (e - 1)),
                  (l = yield fetch(this.url, {
                    signal: s,
                    cache: "reload",
                    headers: a,
                    credentials: this.credentials,
                  })))
              }
              let h = l.headers.get("Etag")
              if (
                (null != h && h.startsWith("W/") && (h = null),
                416 === l.status || (r && h && h !== r))
              )
                throw (
                  (this.mustReload = !0),
                  new O(
                    `Server returned non-matching ETag ${r} after one retry. Check browser extensions and servers for issues that may affect correct ETag headers.`,
                  )
                )
              if (l.status >= 300)
                throw new Error(`Bad response code: ${l.status}`)
              let u = l.headers.get("Content-Length")
              if (200 === l.status && (!u || +u > e))
                throw (
                  i && i.abort(),
                  new Error(
                    "Server returned no content-length header or content-length exceeding request. Check that your storage backend supports HTTP Byte Serving.",
                  )
                )
              return {
                data: yield l.arrayBuffer(),
                etag: h || void 0,
                cacheControl: l.headers.get("Cache-Control") || void 0,
                expires: l.headers.get("Expires") || void 0,
              }
            })
          }
        }
      s(k, "FetchSource")
      var E = k
      function S(t, e) {
        let n = t.getUint32(e + 4, !0),
          r = t.getUint32(e + 0, !0)
        return n * i(2, 32) + r
      }
      function D(t, e) {
        let n = new DataView(t),
          r = n.getUint8(7)
        if (r > 3)
          throw new Error(
            `Archive is spec version ${r} but this library supports up to spec version 3`,
          )
        return {
          specVersion: r,
          rootDirectoryOffset: S(n, 8),
          rootDirectoryLength: S(n, 16),
          jsonMetadataOffset: S(n, 24),
          jsonMetadataLength: S(n, 32),
          leafDirectoryOffset: S(n, 40),
          leafDirectoryLength: S(n, 48),
          tileDataOffset: S(n, 56),
          tileDataLength: S(n, 64),
          numAddressedTiles: S(n, 72),
          numTileEntries: S(n, 80),
          numTileContents: S(n, 88),
          clustered: 1 === n.getUint8(96),
          internalCompression: n.getUint8(97),
          tileCompression: n.getUint8(98),
          tileType: n.getUint8(99),
          minZoom: n.getUint8(100),
          maxZoom: n.getUint8(101),
          minLon: n.getInt32(102, !0) / 1e7,
          minLat: n.getInt32(106, !0) / 1e7,
          maxLon: n.getInt32(110, !0) / 1e7,
          maxLat: n.getInt32(114, !0) / 1e7,
          centerZoom: n.getUint8(118),
          centerLon: n.getInt32(119, !0) / 1e7,
          centerLat: n.getInt32(123, !0) / 1e7,
          etag: e,
        }
      }
      function I(t) {
        let e = { buf: new Uint8Array(t), pos: 0 },
          n = p(e),
          r = [],
          i = 0
        for (let t = 0; t < n; t++) {
          let t = p(e)
          ;(r.push({ tileId: i + t, offset: 0, length: 0, runLength: 1 }),
            (i += t))
        }
        for (let t = 0; t < n; t++) r[t].runLength = p(e)
        for (let t = 0; t < n; t++) r[t].length = p(e)
        for (let t = 0; t < n; t++) {
          let n = p(e)
          r[t].offset =
            0 === n && t > 0 ? r[t - 1].offset + r[t - 1].length : n - 1
        }
        return r
      }
      ;(s(S, "getUint64"), s(D, "bytesToHeader"), s(I, "deserializeIndex"))
      var Z = class extends Error {}
      s(Z, "EtagMismatch")
      var O = Z
      function R(t, e) {
        return o(this, null, function* () {
          let n = yield t.getBytes(0, 16384)
          if (19792 !== new DataView(n.data).getUint16(0, !0))
            throw new Error("Wrong magic number for PMTiles archive")
          let r = D(n.data.slice(0, 127), n.etag),
            i = n.data.slice(
              r.rootDirectoryOffset,
              r.rootDirectoryOffset + r.rootDirectoryLength,
            ),
            s = `${t.getKey()}|${r.etag || ""}|${r.rootDirectoryOffset}|${r.rootDirectoryLength}`,
            o = I(yield e(i, r.internalCompression))
          return [r, [s, o.length, o]]
        })
      }
      function $(t, e, n, r, i, s) {
        return o(this, null, function* () {
          let o = yield t.getBytes(n, r, s, i.etag),
            a = I(yield e(o.data, i.internalCompression))
          if (0 === a.length) throw new Error("Empty directory is invalid")
          return a
        })
      }
      ;(s(R, "getHeaderAndRoot"), s($, "getDirectory"))
      var P = class {
        constructor(t = 100, e = !0, n = x) {
          ;((this.cache = new Map()),
            (this.maxCacheEntries = t),
            (this.counter = 1),
            (this.decompress = n))
        }
        getHeader(t) {
          return o(this, null, function* () {
            let e = t.getKey(),
              n = this.cache.get(e)
            if (n) return ((n.lastUsed = this.counter++), n.data)
            let r = yield R(t, this.decompress)
            return (
              r[1] &&
                this.cache.set(r[1][0], {
                  lastUsed: this.counter++,
                  data: r[1][2],
                }),
              this.cache.set(e, { lastUsed: this.counter++, data: r[0] }),
              this.prune(),
              r[0]
            )
          })
        }
        getDirectory(t, e, n, r, i) {
          return o(this, null, function* () {
            let s = `${t.getKey()}|${r.etag || ""}|${e}|${n}`,
              o = this.cache.get(s)
            if (o) return ((o.lastUsed = this.counter++), o.data)
            let a = yield $(t, this.decompress, e, n, r, i)
            return (
              this.cache.set(s, { lastUsed: this.counter++, data: a }),
              this.prune(),
              a
            )
          })
        }
        prune() {
          if (this.cache.size > this.maxCacheEntries) {
            let t,
              e = 1 / 0
            ;(this.cache.forEach((n, r) => {
              n.lastUsed < e && ((e = n.lastUsed), (t = r))
            }),
              t && this.cache.delete(t))
          }
        }
        invalidate(t) {
          return o(this, null, function* () {
            this.cache.delete(t.getKey())
          })
        }
      }
      s(P, "ResolvedValueCache")
      var F = P,
        H = class {
          constructor(t = 100, e = !0, n = x) {
            ;((this.cache = new Map()),
              (this.invalidations = new Map()),
              (this.pendingFetches = new Map()),
              (this.maxCacheEntries = t),
              (this.counter = 1),
              (this.decompress = n))
          }
          getHeader(t) {
            return o(this, null, function* () {
              let e = t.getKey(),
                n = this.cache.get(e)
              if (n) return ((n.lastUsed = this.counter++), yield n.data)
              let r = new Promise((e, n) => {
                R(t, this.decompress)
                  .then(t => {
                    ;(t[1] &&
                      this.cache.set(t[1][0], {
                        lastUsed: this.counter++,
                        data: Promise.resolve(t[1][2]),
                      }),
                      e(t[0]),
                      this.prune())
                  })
                  .catch(t => {
                    n(t)
                  })
              })
              return (
                this.cache.set(e, { lastUsed: this.counter++, data: r }),
                r
              )
            })
          }
          trackSignal(t, e, n) {
            ;(e.refs++,
              n.addEventListener(
                "abort",
                () => {
                  --e.refs <= 0 &&
                    this.pendingFetches.get(t) === e &&
                    (e.controller.abort(),
                    this.cache.delete(t),
                    this.pendingFetches.delete(t))
                },
                { once: !0 },
              ))
          }
          getDirectory(t, e, n, r, i) {
            return o(this, null, function* () {
              let s = `${t.getKey()}|${r.etag || ""}|${e}|${n}`,
                o = this.cache.get(s)
              if (o) {
                o.lastUsed = this.counter++
                let t = this.pendingFetches.get(s)
                return (
                  t &&
                    this.trackSignal(
                      s,
                      t,
                      null != i ? i : new AbortController().signal,
                    ),
                  yield o.data
                )
              }
              let a = new AbortController(),
                l = { controller: a, refs: 0 }
              ;(this.trackSignal(
                s,
                l,
                null != i ? i : new AbortController().signal,
              ),
                this.pendingFetches.set(s, l))
              let h = new Promise((i, o) => {
                $(t, this.decompress, e, n, r, a.signal)
                  .then(t => {
                    ;(this.pendingFetches.delete(s), i(t), this.prune())
                  })
                  .catch(t => {
                    o(t)
                  })
              })
              return (
                this.cache.set(s, { lastUsed: this.counter++, data: h }),
                h
              )
            })
          }
          prune() {
            if (this.cache.size >= this.maxCacheEntries) {
              let t,
                e = 1 / 0
              ;(this.cache.forEach((n, r) => {
                n.lastUsed < e && ((e = n.lastUsed), (t = r))
              }),
                t && this.cache.delete(t))
            }
          }
          invalidate(t) {
            return o(this, null, function* () {
              let e = t.getKey()
              if (this.invalidations.get(e))
                return yield this.invalidations.get(e)
              this.cache.delete(t.getKey())
              let n = new Promise((n, r) => {
                this.getHeader(t)
                  .then(t => {
                    ;(n(), this.invalidations.delete(e))
                  })
                  .catch(t => {
                    r(t)
                  })
              })
              this.invalidations.set(e, n)
            })
          }
        }
      s(H, "SharedPromiseCache")
      var B = H,
        j = class {
          constructor(t, e, n) {
            ;((this.source = "string" == typeof t ? new E(t) : t),
              (this.decompress = n || x),
              (this.cache = e || new B()))
          }
          getHeader() {
            return o(this, null, function* () {
              return yield this.cache.getHeader(this.source)
            })
          }
          getZxyAttempt(t, e, n, r) {
            return o(this, null, function* () {
              let i = v(t, e, n),
                s = yield this.cache.getHeader(this.source)
              if (
                (null == r || r.throwIfAborted(),
                t < s.minZoom || t > s.maxZoom)
              )
                return
              let o = s.rootDirectoryOffset,
                a = s.rootDirectoryLength
              for (let t = 0; t <= 3; t++) {
                let t = yield this.cache.getDirectory(this.source, o, a, s, r)
                null == r || r.throwIfAborted()
                let e = C(t, i)
                if (!e) return
                if (e.runLength > 0) {
                  let t = yield this.source.getBytes(
                    s.tileDataOffset + e.offset,
                    e.length,
                    r,
                    s.etag,
                  )
                  return {
                    data: yield this.decompress(t.data, s.tileCompression),
                    cacheControl: t.cacheControl,
                    expires: t.expires,
                  }
                }
                ;((o = s.leafDirectoryOffset + e.offset), (a = e.length))
              }
              throw new Error("Maximum directory depth exceeded")
            })
          }
          getZxy(t, e, n, r) {
            return o(this, null, function* () {
              try {
                return yield this.getZxyAttempt(t, e, n, r)
              } catch (i) {
                if (i instanceof O)
                  return (
                    this.cache.invalidate(this.source),
                    yield this.getZxyAttempt(t, e, n, r)
                  )
                throw i
              }
            })
          }
          getMetadataAttempt() {
            return o(this, null, function* () {
              let t = yield this.cache.getHeader(this.source),
                e = yield this.source.getBytes(
                  t.jsonMetadataOffset,
                  t.jsonMetadataLength,
                  void 0,
                  t.etag,
                ),
                n = yield this.decompress(e.data, t.internalCompression),
                r = new TextDecoder("utf-8")
              return JSON.parse(r.decode(n))
            })
          }
          getMetadata() {
            return o(this, null, function* () {
              try {
                return yield this.getMetadataAttempt()
              } catch (t) {
                if (t instanceof O)
                  return (
                    this.cache.invalidate(this.source),
                    yield this.getMetadataAttempt()
                  )
                throw t
              }
            })
          }
          getTileJson(t) {
            return o(this, null, function* () {
              let e = yield this.getHeader(),
                n = yield this.getMetadata(),
                r = M(e.tileType)
              return {
                tilejson: "3.0.0",
                scheme: "xyz",
                tiles: [`${t}/{z}/{x}/{y}${r}`],
                vector_layers: n.vector_layers,
                attribution: n.attribution,
                description: n.description,
                name: n.name,
                version: n.version,
                bounds: [e.minLon, e.minLat, e.maxLon, e.maxLat],
                center: [e.centerLon, e.centerLat, e.centerZoom],
                minzoom: e.minZoom,
                maxzoom: e.maxZoom,
              }
            })
          }
        }
      s(j, "PMTiles")
      var K = j
      ;((e.Compression = b),
        (e.EtagMismatch = O),
        (e.FetchSource = E),
        (e.FileSource = A),
        (e.PMTiles = K),
        (e.Protocol = c),
        (e.ResolvedValueCache = F),
        (e.SharedPromiseCache = B),
        (e.TileType = T),
        (e.bytesToHeader = D),
        (e.findTile = C),
        (e.getUint64 = S),
        (e.leafletRasterLayer = l),
        (e.readVarint = p),
        (e.tileIdToZxy = m),
        (e.tileTypeExt = M),
        (e.zxyToTileId = v))
    },
  },
])
//# sourceMappingURL=earth-roof-catalog.022bd3081c04.js.map
