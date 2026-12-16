import assert from 'node:assert/strict'
import test from 'node:test'

import { loadConfig } from '../config.js'

function productionEnv(overrides = {}) {
  return {
    NODE_ENV: 'production',
    DATABASE_URL: 'postgresql://example.invalid/platform',
    DATABASE_SSL: 'false',
    APP_ORIGINS: 'https://platform.example',
    PUBLIC_WEBSOCKET_ORIGIN: 'https://api.example',
    VERIFICATION_CODE_SECRET: 'test-secret-that-is-at-least-32-characters',
    SECURE_COOKIES: 'true',
    ALLOW_BEARER_AUTH: 'false',
    TRUST_PROXY: '1',
    SEED_ON_START: 'false',
    ...overrides
  }
}

test('production configuration rejects automatic demo seeding', () => {
  assert.throws(
    () => loadConfig(productionEnv({ SEED_ON_START: 'true' })),
    /SEED_ON_START cannot be enabled in production/
  )
})

test('production configuration normalizes HTTPS into an absolute WSS origin', () => {
  const config = loadConfig(productionEnv())
  assert.equal(config.publicWebsocketOrigin, 'wss://api.example')
  assert.equal(config.seedOnStart, false)
})

test('public production rejects all-proxy trust', () => {
  assert.throws(
    () => loadConfig(productionEnv({ TRUST_PROXY: 'true' })),
    /TRUST_PROXY must be an explicit hop count/
  )
})

test('mail relay configuration requires HTTPS and a strong paired secret', () => {
  assert.throws(
    () =>
      loadConfig(
        productionEnv({
          MAIL_RELAY_URL: 'http://platform.example/api/mail-relay',
          MAIL_RELAY_SECRET: 'x'.repeat(32)
        })
      ),
    /credential-free HTTPS URL/
  )
  assert.throws(
    () =>
      loadConfig(
        productionEnv({
          MAIL_RELAY_URL: 'https://platform.example/api/mail-relay',
          MAIL_RELAY_SECRET: 'too-short'
        })
      ),
    /at least 32 characters/
  )
  assert.throws(
    () =>
      loadConfig(
        productionEnv({
          MAIL_RELAY_URL: 'https://platform.example/api/mail-relay'
        })
      ),
    /must be configured together/
  )
})

test('valid production mail relay configuration is exposed to the provider', () => {
  const config = loadConfig(
    productionEnv({
      MAIL_RELAY_URL: 'https://platform.example/api/mail-relay\r',
      MAIL_RELAY_SECRET: `${'x'.repeat(32)}\r`
    })
  )
  assert.equal(config.mailRelayUrl, 'https://platform.example/api/mail-relay')
  assert.equal(config.mailRelaySecret, 'x'.repeat(32))
})

test('partial S3 configuration is rejected on startup', () => {
  assert.throws(
    () => loadConfig(productionEnv({ S3_BUCKET: 'platform-files' })),
    /must be configured together/
  )
  assert.throws(
    () =>
      loadConfig(
        productionEnv({ S3_PUBLIC_ENDPOINT: 'https://files.example.com' })
      ),
    /must be configured together/
  )
  assert.throws(
    () =>
      loadConfig(
        productionEnv({
          S3_ENDPOINT: 'https://r2.example.com',
          S3_BUCKET: 'platform-files',
          S3_ACCESS_KEY_ID: 'key-only'
        })
      ),
    /must be configured together/
  )
})

test('production S3 endpoints enforce HTTPS outside loopback', () => {
  const valid = loadConfig(
    productionEnv({
      S3_ENDPOINT: 'https://r2.example.com',
      S3_PUBLIC_ENDPOINT: 'https://files.example.com',
      S3_BUCKET: 'platform-files',
      S3_ACCESS_KEY_ID: 'key',
      S3_SECRET_ACCESS_KEY: 'secret'
    })
  )
  assert.equal(valid.s3Endpoint, 'https://r2.example.com')
  assert.equal(valid.s3PublicEndpoint, 'https://files.example.com')

  assert.throws(
    () =>
      loadConfig(
        productionEnv({
          S3_ENDPOINT: 'http://minio.internal:9000',
          S3_BUCKET: 'platform-files',
          S3_ACCESS_KEY_ID: 'key',
          S3_SECRET_ACCESS_KEY: 'secret'
        })
      ),
    /S3_ENDPOINT must use HTTPS in production/
  )

  assert.throws(
    () =>
      loadConfig(
        productionEnv({
          S3_ENDPOINT: 'https://r2.example.com',
          S3_PUBLIC_ENDPOINT: 'http://minio.example:9000',
          S3_BUCKET: 'platform-files',
          S3_ACCESS_KEY_ID: 'key',
          S3_SECRET_ACCESS_KEY: 'secret'
        })
      ),
    /S3_PUBLIC_ENDPOINT must use HTTPS in production/
  )

  const loopbackAllowed = loadConfig(
    productionEnv({
      APP_ORIGINS: 'http://localhost:7777',
      PUBLIC_WEBSOCKET_ORIGIN: 'ws://localhost:7777',
      SECURE_COOKIES: 'false',
      TRUST_PROXY: 'false',
      S3_ENDPOINT: 'http://127.0.0.1:9000',
      S3_PUBLIC_ENDPOINT: 'http://localhost:9000',
      S3_BUCKET: 'platform-files',
      S3_ACCESS_KEY_ID: 'key',
      S3_SECRET_ACCESS_KEY: 'secret'
    })
  )
  assert.equal(loopbackAllowed.s3Endpoint, 'http://127.0.0.1:9000')
  assert.equal(loopbackAllowed.s3PublicEndpoint, 'http://localhost:9000')
})

test('IPv6 loopback origin http://[::1]:5173 is accepted in production', () => {
  const config = loadConfig(
    productionEnv({
      APP_ORIGINS: 'http://[::1]:5173',
      PUBLIC_WEBSOCKET_ORIGIN: 'ws://[::1]:5173',
      SECURE_COOKIES: 'false',
      TRUST_PROXY: 'false'
    })
  )

  assert.deepEqual(config.appOrigins, ['http://[::1]:5173'])
  assert.equal(config.publicWebsocketOrigin, 'ws://[::1]:5173')
})

test('partial AI and TURN configurations fail fast', () => {
  assert.throws(
    () => loadConfig(productionEnv({ AI_API_KEY: 'secret-ai-key' })),
    /AI_API_URL is required/
  )
  assert.throws(
    () => loadConfig(productionEnv({ AI_API_URL: 'http://ai.example/v1' })),
    /Production AI_API_URL must use HTTPS/
  )
  assert.throws(
    () => loadConfig(productionEnv({ TURN_USERNAME: 'turn-user' })),
    /TURN_URL is required/
  )
  assert.throws(
    () =>
      loadConfig(
        productionEnv({
          TURN_URL: 'turn:turn.example:3478',
          TURN_USERNAME: 'turn-user'
        })
      ),
    /TURN_USERNAME and TURN_CREDENTIAL must be configured together/
  )
})
