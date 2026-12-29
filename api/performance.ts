import { reportVersion } from "./_benchmark"
import { put } from "@vercel/blob"

const response = (status: number) => new Response(null, { status })

export async function POST(request: Request) {
  const { headers } = request
  if (
    headers.get("sec-fetch-site") !== "same-origin" ||
    headers.get("x-performance-opt-in") !== "1" ||
    headers.get("origin") !== new URL(request.url).origin
  )
    return response(403)
  if (headers.get("content-type") !== "application/json") return response(415)
  const size = Number(headers.get("content-length"))
  if (!(size > 0 && size <= 2048)) return response(413)
  const report: unknown = await request.json().catch(() => null)
  const version = reportVersion(report)
  if (!version) return response(400)

  try {
    await put(`performance/${version}/sample.json`, JSON.stringify(report), {
      access: "private",
      addRandomSuffix: true,
      ttlDays: 30,
    })
    return response(204)
  } catch {
    return response(503)
  }
}
