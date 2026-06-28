import { randomBytes } from "node:crypto"

const KEY_PREFIX = "ksw_"
const KEY_BYTES = 32

export function generateApiKey(): string {
  const raw = randomBytes(KEY_BYTES).toString("hex")
  return `${KEY_PREFIX}${raw}`
}

export function validateApiKeyFormat(key: string): boolean {
  return key.startsWith(KEY_PREFIX) && key.length === KEY_PREFIX.length + KEY_BYTES * 2
}
