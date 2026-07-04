import { prisma } from "./prisma"

export async function resolveBusinessId(idOrSlug: string, apiKey?: string): Promise<string | null> {
  const byId = await prisma.business.findUnique({ where: { id: idOrSlug }, select: { id: true, apiKey: true } })
  if (byId) {
    if (apiKey && byId.apiKey !== apiKey) return null
    return byId.id
  }

  const bySlug = await prisma.business.findUnique({ where: { slug: idOrSlug }, select: { id: true, apiKey: true } })
  if (bySlug) {
    if (apiKey && bySlug.apiKey !== apiKey) return null
    return bySlug.id
  }

  return null
}

export async function resolveBusinessFromHeaders(
  businessId: string | null,
  apiKey: string | null,
  hostname?: string | null,
): Promise<string | null> {
  if (apiKey) {
    const byKey = await prisma.business.findUnique({ where: { apiKey }, select: { id: true } })
    if (byKey) return byKey.id
  }

  if (businessId) {
    return resolveBusinessId(businessId, apiKey || undefined)
  }

  if (hostname) {
    const hostnameClean = hostname.replace(/^www\./, "").split(":")[0]
    const byHost = await prisma.business.findFirst({
      where: {
        OR: [
          { slug: hostnameClean },
          { slug: hostnameClean.replace(/[^a-z0-9]/g, "_") },
        ],
      },
      select: { id: true },
    })
    if (byHost) return byHost.id
  }

  const count = await prisma.business.count()
  if (count === 1) {
    const single = await prisma.business.findFirst({ select: { id: true } })
    return single?.id ?? null
  }

  return null
}
