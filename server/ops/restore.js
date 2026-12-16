import { Buffer } from 'node:buffer'
import { createDecipheriv } from 'node:crypto'
import { createReadStream, createWriteStream } from 'node:fs'
import { mkdtemp, open, rm, stat } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import process from 'node:process'
import { spawn } from 'node:child_process'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { pathToFileURL } from 'node:url'

const MAGIC = Buffer.from('ICPBKP1')
const TAG_LENGTH = 16
const IV_LENGTH = 12
const MIN_BACKUP_BYTES = MAGIC.length + IV_LENGTH + TAG_LENGTH

function required(name, env = process.env) {
  const value = env[name]
  if (!value) throw new Error(`${name} is required`)
  return value
}

function run(command, args) {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(command, args, {
      stdio: ['ignore', 'inherit', 'inherit']
    })
    child.once('error', reject)
    child.once('exit', (code) =>
      code === 0
        ? resolvePromise()
        : reject(new Error(`${command} exited with ${code}`))
    )
  })
}

export async function restoreBackup({
  backupFile = process.env.BACKUP_FILE,
  databaseUrl = process.env.DATABASE_URL,
  encryptionKeyBase64 = process.env.BACKUP_ENCRYPTION_KEY,
  confirmRestore = process.env.CONFIRM_RESTORE,
  runCommand = run
} = {}) {
  if (confirmRestore !== 'RESTORE') {
    throw new Error(
      'Set CONFIRM_RESTORE=RESTORE to acknowledge the destructive restore'
    )
  }
  if (!backupFile) throw new Error('BACKUP_FILE is required')
  if (!databaseUrl) throw new Error('DATABASE_URL is required')
  if (!encryptionKeyBase64) throw new Error('BACKUP_ENCRYPTION_KEY is required')

  const source = resolve(backupFile)
  const encryptionKey = Buffer.from(encryptionKeyBase64, 'base64')
  if (encryptionKey.length !== 32) {
    throw new Error('Invalid BACKUP_ENCRYPTION_KEY')
  }

  const { size } = await stat(source)
  if (size < MIN_BACKUP_BYTES) {
    throw new Error('Invalid backup file: file is truncated or too small')
  }

  const header = Buffer.alloc(MAGIC.length + IV_LENGTH)
  const tag = Buffer.alloc(TAG_LENGTH)
  let handle
  try {
    handle = await open(source, 'r')
    const headerRead = await handle.read(header, 0, header.length, 0)
    const tagRead = await handle.read(tag, 0, tag.length, size - tag.length)
    if (
      headerRead.bytesRead !== header.length ||
      tagRead.bytesRead !== tag.length
    ) {
      throw new Error('Invalid backup file: failed to read header or auth tag')
    }
  } finally {
    await handle?.close()
  }

  if (!header.subarray(0, MAGIC.length).equals(MAGIC)) {
    throw new Error('Invalid backup header')
  }

  const directory = await mkdtemp(join(tmpdir(), 'icp-restore-'))
  const dumpFile = join(directory, 'database.dump')
  try {
    const decipher = createDecipheriv(
      'aes-256-gcm',
      encryptionKey,
      header.subarray(MAGIC.length)
    )
    decipher.setAuthTag(tag)
    const ciphertextEnd = size - tag.length - 1
    const ciphertextStream =
      ciphertextEnd >= header.length
        ? createReadStream(source, {
            start: header.length,
            end: ciphertextEnd
          })
        : Readable.from([])
    await pipeline(ciphertextStream, decipher, createWriteStream(dumpFile))
    await runCommand('pg_restore', [
      '--dbname',
      databaseUrl,
      '--clean',
      '--if-exists',
      '--no-owner',
      dumpFile
    ])
  } finally {
    await rm(directory, { recursive: true, force: true })
  }
}

function isMainModule() {
  return (
    Boolean(process.argv[1]) &&
    pathToFileURL(resolve(process.argv[1])).href === import.meta.url
  )
}

if (isMainModule()) {
  await restoreBackup({
    backupFile: required('BACKUP_FILE'),
    databaseUrl: required('DATABASE_URL'),
    encryptionKeyBase64: required('BACKUP_ENCRYPTION_KEY'),
    confirmRestore: process.env.CONFIRM_RESTORE
  })
  process.stdout.write('PostgreSQL restore completed\n')
}
