import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { createCipheriv, randomBytes } from 'node:crypto'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, test } from 'node:test'

import { restoreBackup } from '../ops/restore.js'

const tempDirectories = []

afterEach(async () => {
  await Promise.all(
    tempDirectories
      .splice(0)
      .map((directory) => rm(directory, { force: true, recursive: true }))
  )
})

function createEncryptedBackup(plaintext, key) {
  const magic = Buffer.from('ICPBKP1')
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const ciphertext = Buffer.concat([cipher.update(plaintext), cipher.final()])
  const authTag = cipher.getAuthTag()
  return Buffer.concat([magic, iv, ciphertext, authTag])
}

test('restoreBackup validates confirmation, required args, and encryption key length', async () => {
  const key = randomBytes(32).toString('base64')

  await assert.rejects(
    () =>
      restoreBackup({
        backupFile: 'backup.enc',
        databaseUrl: 'postgresql://platform:platform@127.0.0.1:5432/platform',
        encryptionKeyBase64: key,
        confirmRestore: 'NO'
      }),
    /CONFIRM_RESTORE=RESTORE/
  )

  await assert.rejects(
    () =>
      restoreBackup({
        backupFile: 'backup.enc',
        databaseUrl: 'postgresql://platform:platform@127.0.0.1:5432/platform',
        encryptionKeyBase64: Buffer.from('short').toString('base64'),
        confirmRestore: 'RESTORE'
      }),
    /Invalid BACKUP_ENCRYPTION_KEY/
  )
})

test('restoreBackup rejects truncated files cleanly without leaking file handles', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'icp-restore-test-'))
  tempDirectories.push(directory)
  const backupFile = join(directory, 'truncated.enc')
  await writeFile(backupFile, Buffer.from('ICPBKP1short'))

  await assert.rejects(
    () =>
      restoreBackup({
        backupFile,
        databaseUrl: 'postgresql://platform:platform@127.0.0.1:5432/platform',
        encryptionKeyBase64: randomBytes(32).toString('base64'),
        confirmRestore: 'RESTORE',
        runCommand: async () => {
          throw new Error('pg_restore should not be called')
        }
      }),
    /truncated or too small/
  )

  // On Windows an unclosed file handle prevents deleting the file/directory.
  await rm(directory, { recursive: true, force: false })
})

test('restoreBackup rejects invalid headers and tampered ciphertexts cleanly', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'icp-restore-test-'))
  tempDirectories.push(directory)
  const key = randomBytes(32)

  const badHeaderFile = join(directory, 'bad-header.enc')
  await writeFile(badHeaderFile, Buffer.alloc(64, 0x41))

  await assert.rejects(
    () =>
      restoreBackup({
        backupFile: badHeaderFile,
        databaseUrl: 'postgresql://platform:platform@127.0.0.1:5432/platform',
        encryptionKeyBase64: key.toString('base64'),
        confirmRestore: 'RESTORE',
        runCommand: async () => {
          throw new Error('pg_restore should not be called')
        }
      }),
    /Invalid backup header/
  )

  const tamperedFile = join(directory, 'tampered.enc')
  const validPayload = createEncryptedBackup(
    Buffer.from('PGDMP-secret-dump'),
    key
  )
  validPayload[validPayload.length - 1] ^= 0xff
  await writeFile(tamperedFile, validPayload)

  await assert.rejects(() =>
    restoreBackup({
      backupFile: tamperedFile,
      databaseUrl: 'postgresql://platform:platform@127.0.0.1:5432/platform',
      encryptionKeyBase64: key.toString('base64'),
      confirmRestore: 'RESTORE',
      runCommand: async () => {
        throw new Error('pg_restore should not be called')
      }
    })
  )

  await rm(directory, { recursive: true, force: false })
})

test('restoreBackup decrypts valid archive and invokes pg_restore', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'icp-restore-test-'))
  tempDirectories.push(directory)
  const key = randomBytes(32)
  const plaintext = Buffer.from('PGDMP-test-payload')
  const backupFile = join(directory, 'valid.enc')
  await writeFile(backupFile, createEncryptedBackup(plaintext, key))

  const calls = []
  let decryptedBytes = null

  await restoreBackup({
    backupFile,
    databaseUrl: 'postgresql://platform:platform@127.0.0.1:5432/platform',
    encryptionKeyBase64: key.toString('base64'),
    confirmRestore: 'RESTORE',
    runCommand: async (command, args) => {
      calls.push({ command, args })
      decryptedBytes = await readFile(args[args.length - 1])
    }
  })

  assert.equal(calls.length, 1)
  assert.equal(calls[0].command, 'pg_restore')
  assert.deepEqual(decryptedBytes, plaintext)
})
