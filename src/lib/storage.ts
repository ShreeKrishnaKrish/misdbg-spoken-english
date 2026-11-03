// Private video storage on any S3-compatible bucket (Cloudflare R2, AWS S3, Backblaze B2, MinIO…).
// The bucket must stay PRIVATE. Browsers only ever receive short-lived signed URLs.
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, ListObjectsV2Command, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

let client: S3Client | null = null

function cfg() {
  const { S3_BUCKET, S3_REGION, S3_ENDPOINT, S3_ACCESS_KEY_ID, S3_SECRET_ACCESS_KEY } = process.env
  if (!S3_BUCKET || !S3_ACCESS_KEY_ID || !S3_SECRET_ACCESS_KEY) return null
  // Backblaze B2 signs requests with the region inside its endpoint (s3.<region>.backblazeb2.com),
  // so derive it automatically when S3_REGION is empty or "auto".
  const b2Region = S3_ENDPOINT?.match(/s3\.([a-z0-9-]+)\.backblazeb2\.com/i)?.[1]
  const region = S3_REGION && S3_REGION !== 'auto' ? S3_REGION : b2Region ?? 'auto'
  const endpoint = S3_ENDPOINT ? (S3_ENDPOINT.startsWith('http') ? S3_ENDPOINT : `https://${S3_ENDPOINT}`) : undefined
  return { bucket: S3_BUCKET, region, endpoint, key: S3_ACCESS_KEY_ID, secret: S3_SECRET_ACCESS_KEY }
}

export const storageConfigured = () => cfg() !== null

function s3() {
  const c = cfg()
  if (!c) throw new Error('Video storage is not configured (S3_* environment variables are missing).')
  client ??= new S3Client({
    region: c.region,
    endpoint: c.endpoint,
    forcePathStyle: Boolean(c.endpoint),
    credentials: { accessKeyId: c.key, secretAccessKey: c.secret },
    // R2 and some S3-compatible stores reject the newer default checksum headers on presigned PUTs.
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
  })
  return { client, bucket: c.bucket }
}

/**
 * A URL the browser can PUT one file to for the next few minutes.
 *
 * Deliberately does NOT sign a Content-Type. Signing it would force the browser to send a
 * matching Content-Type header, and the simple CORS presets offered by storage dashboards
 * (Backblaze B2's web form in particular) do not allow that header — the upload is then
 * refused before it starts. The file's real type is recorded from the key's extension, which
 * this server chose, so dropping the header costs nothing.
 */
export async function signedUploadUrl(key: string, seconds = 600) {
  const { client, bucket } = s3()
  return getSignedUrl(client, new PutObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: seconds })
}

/** A URL the browser can GET (play) one file from for the next few minutes. */
export async function signedPlaybackUrl(key: string, seconds = 600) {
  const { client, bucket } = s3()
  // The file's Content-Type was set at upload, so no response overrides are needed
  // (not every S3-compatible provider supports them).
  return getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: seconds })
}

/** Size and type of an uploaded object, or null if it does not exist. */
export async function headObject(key: string): Promise<{ size: number; contentType?: string } | null> {
  const { client, bucket } = s3()
  try {
    const r = await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }))
    return { size: Number(r.ContentLength ?? 0), contentType: r.ContentType }
  } catch (e) {
    const status = (e as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode
    if (status === 404 || status === 403) return null
    throw e
  }
}

/** Writes one object from the server itself (used by the fallback upload route). */
export async function putObject(key: string, body: Buffer, contentType: string) {
  const { client, bucket } = s3()
  await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: body, ContentType: contentType }))
}

/** How much the bucket currently holds, for the admin storage page. Capped so a huge bucket
 *  cannot stall the page; `partial` says whether the count stopped early. */
export async function storageUsage(maxPages = 20) {
  const { client, bucket } = s3()
  let files = 0, bytes = 0, token: string | undefined, pages = 0
  do {
    const r = await client.send(new ListObjectsV2Command({ Bucket: bucket, ContinuationToken: token }))
    for (const o of r.Contents ?? []) { files++; bytes += Number(o.Size ?? 0) }
    token = r.IsTruncated ? r.NextContinuationToken : undefined
  } while (token && ++pages < maxPages)
  return { files, bytes, partial: Boolean(token) }
}

/** Where to manage this bucket in the provider's own dashboard. */
export function bucketConsoleUrl() {
  const ep = process.env.S3_ENDPOINT ?? ''
  if (/backblazeb2\.com/i.test(ep)) return 'https://secure.backblaze.com/b2_buckets.htm'
  if (/r2\.cloudflarestorage\.com/i.test(ep)) return 'https://dash.cloudflare.com/?to=/:account/r2/overview'
  if (/idrivee2/i.test(ep)) return 'https://app.idrivee2.com'
  return undefined
}

export async function deleteObject(key: string) {
  const { client, bucket } = s3()
  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }))
}
