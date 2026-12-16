import assert from 'node:assert/strict'
import test from 'node:test'

import { createObjectStorage } from '../services/object-storage.js'

test('R2 upload URLs do not request unsupported full-object CRC32 checksums', async () => {
  const storage = createObjectStorage({
    s3Endpoint: 'https://example.r2.cloudflarestorage.com',
    s3Region: 'auto',
    s3Bucket: 'test-bucket',
    s3AccessKeyId: 'test-access-key',
    s3SecretAccessKey: 'test-secret-key',
    s3ForcePathStyle: false
  })

  const uploadUrl = new URL(
    await storage.createUploadUrl({
      key: 'tmp/example.png',
      mimeType: 'image/png',
      sizeBytes: 128
    })
  )

  assert.equal(uploadUrl.searchParams.has('x-amz-checksum-crc32'), false)
  assert.equal(
    uploadUrl.searchParams.has('x-amz-sdk-checksum-algorithm'),
    false
  )
})

test('createObjectStorage returns null when S3 is unconfigured', () => {
  assert.equal(createObjectStorage({}), null)
  assert.equal(
    createObjectStorage({
      s3Endpoint: 'http://127.0.0.1:9000',
      s3Bucket: 'platform-files'
    }),
    null
  )
})

test('S3_PUBLIC_ENDPOINT signs presigned URLs for browser host while keeping internal endpoint separate', async () => {
  const storage = createObjectStorage({
    s3Endpoint: 'http://minio:9000',
    s3PublicEndpoint: 'http://localhost:9000',
    s3Region: 'us-east-1',
    s3Bucket: 'platform-files',
    s3AccessKeyId: 'platform',
    s3SecretAccessKey: 'platform-development-secret',
    s3ForcePathStyle: true
  })

  const uploadUrl = new URL(
    await storage.createUploadUrl({
      key: 'tmp/sample.png',
      mimeType: 'image/png',
      sizeBytes: 256
    })
  )
  const downloadUrl = new URL(
    await storage.createDownloadUrl({
      key: 'files/sample.png',
      contentDisposition: 'inline',
      contentType: 'image/png'
    })
  )

  assert.equal(uploadUrl.origin, 'http://localhost:9000')
  assert.equal(uploadUrl.pathname, '/platform-files/tmp/sample.png')
  assert.match(
    uploadUrl.searchParams.get('X-Amz-SignedHeaders') || '',
    /\bhost\b/
  )

  assert.equal(downloadUrl.origin, 'http://localhost:9000')
  assert.equal(downloadUrl.pathname, '/platform-files/files/sample.png')
  assert.match(
    downloadUrl.searchParams.get('X-Amz-SignedHeaders') || '',
    /\bhost\b/
  )
})
