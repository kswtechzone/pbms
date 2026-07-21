import { NextRequest } from "next/server"
import { getSession } from "@/lib/auth"

const clients = new Map<string, Set<ReadableStreamDefaultController>>()

function subscribe(businessId: string, controller: ReadableStreamDefaultController) {
  if (!clients.has(businessId)) {
    clients.set(businessId, new Set())
  }
  clients.get(businessId)!.add(controller)
}

function unsubscribe(businessId: string, controller: ReadableStreamDefaultController) {
  clients.get(businessId)?.delete(controller)
  if (clients.get(businessId)?.size === 0) {
    clients.delete(businessId)
  }
}

export function broadcastToBusiness(
  businessId: string,
  event: string,
  data: unknown,
) {
  const subs = clients.get(businessId)
  if (!subs) return

  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
  const encoder = new TextEncoder()

  for (const controller of subs) {
    try {
      controller.enqueue(encoder.encode(payload))
    } catch {
      subs.delete(controller)
    }
  }
}

export async function GET(request: NextRequest) {
  const session = await getSession()
  if (!session) {
    return new Response("Unauthorized", { status: 401 })
  }

  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    start(controller) {
      controller.enqueue(encoder.encode("event: connected\ndata: {}\n\n"))

      subscribe(session.businessId, controller)

      const heartbeat = setInterval(() => {
        try {
          controller.enqueue(encoder.encode(": heartbeat\n\n"))
        } catch {
          clearInterval(heartbeat)
        }
      }, 15000)

      request.signal.addEventListener("abort", () => {
        clearInterval(heartbeat)
        unsubscribe(session.businessId, controller)
        try {
          controller.close()
        } catch {}
      })
    },
  })

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  })
}
