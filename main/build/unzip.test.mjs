// @ts-check
import assert from 'node:assert/strict'
import fs from 'node:fs/promises'
import os from 'node:os'
import path from 'node:path'
import { test } from 'node:test'
import zlib from 'node:zlib'
import { unzip } from './unzip.mjs'

/**
 * A zip with stored (not compressed) entries, enough for these tests.
 * @param {{ name: string, data?: string, mode?: number }[]} entries
 */
function makeZip (entries) {
  const locals = []
  const centrals = []
  let offset = 0
  for (const { name, data = '', mode = 0o100644 } of entries) {
    const nameBuf = Buffer.from(name)
    const dataBuf = Buffer.from(data)
    const crc = zlib.crc32(dataBuf)

    const local = Buffer.alloc(30)
    local.writeUInt32LE(0x04034b50, 0)
    local.writeUInt16LE(20, 4) // version needed
    local.writeUInt32LE(crc, 14)
    local.writeUInt32LE(dataBuf.length, 18)
    local.writeUInt32LE(dataBuf.length, 22)
    local.writeUInt16LE(nameBuf.length, 26)

    const central = Buffer.alloc(46)
    central.writeUInt32LE(0x02014b50, 0)
    central.writeUInt16LE((3 << 8) | 20, 4) // made on Unix
    central.writeUInt16LE(20, 6)
    central.writeUInt32LE(crc, 16)
    central.writeUInt32LE(dataBuf.length, 20)
    central.writeUInt32LE(dataBuf.length, 24)
    central.writeUInt16LE(nameBuf.length, 28)
    central.writeUInt32LE((mode << 16) >>> 0, 38)
    central.writeUInt32LE(offset, 42)

    locals.push(local, nameBuf, dataBuf)
    centrals.push(central, nameBuf)
    offset += local.length + nameBuf.length + dataBuf.length
  }
  const centralSize = centrals.reduce((sum, buf) => sum + buf.length, 0)
  const end = Buffer.alloc(22)
  end.writeUInt32LE(0x06054b50, 0)
  end.writeUInt16LE(entries.length, 8)
  end.writeUInt16LE(entries.length, 10)
  end.writeUInt32LE(centralSize, 12)
  end.writeUInt32LE(offset, 16)
  return Buffer.concat([...locals, ...centrals, end])
}

/** @param {(dir: string) => Promise<void>} run */
async function inTempDir (run) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'unzip-test-'))
  try {
    await run(path.join(dir, 'out'))
  } finally {
    await fs.rm(dir, { recursive: true, force: true })
  }
}

test('unpacks files and folders', () => inTempDir(async (out) => {
  await unzip(makeZip([
    { name: 'cv-ocr/', mode: 0o040755 },
    { name: 'cv-ocr/opencv.js', data: 'js' },
    { name: 'cv-ocr/licenses/a.txt', data: 'text' }
  ]), out)
  assert.equal(await fs.readFile(path.join(out, 'cv-ocr/opencv.js'), 'utf8'), 'js')
  assert.equal(await fs.readFile(path.join(out, 'cv-ocr/licenses/a.txt'), 'utf8'), 'text')
}))

test('refuses a symlink entry and writes nothing for it', () => inTempDir(async (out) => {
  const zip = makeZip([{ name: 'link', data: '/etc', mode: 0o120777 }])
  await assert.rejects(unzip(zip, out), /symlink/)
  await assert.rejects(fs.lstat(path.join(out, 'link')))
}))

test('refuses an entry that points outside the target folder', () => inTempDir(async (out) => {
  const zip = makeZip([{ name: '../escaped.txt', data: 'x' }])
  await assert.rejects(unzip(zip, out))
  await assert.rejects(fs.lstat(path.join(out, '..', 'escaped.txt')))
}))
