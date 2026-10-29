import 'server-only'
import { getPayload } from 'payload'
import config from '@payload-config'

/** The Payload instance for server components, server actions and route handlers. */
export async function getPayloadClient() {
  return getPayload({ config: await config })
}
