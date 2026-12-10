// @ts-check
import { createWriteStream } from 'fs'
import fs from 'fs/promises'
import path from 'path'
import { pipeline } from 'stream/promises'
import yauzl from 'yauzl'

const FILE_TYPE_MASK = 0o170000
const SYMLINK = 0o120000

/**
 * Unpacks a zip held in memory into `dir`. Refuses symlinks and any entry
 * that would be written outside `dir`.
 * @param {Buffer} archive
 * @param {string} dir
 */
export async function unzip (archive, dir) {
  const root = path.resolve(dir)
  /** @type {import('yauzl').ZipFile} */
  const zip = await new Promise((resolve, reject) => {
    yauzl.fromBuffer(archive, { lazyEntries: true }, (err, file) => err ? reject(err) : resolve(file))
  })
  await new Promise((resolve, reject) => {
    zip.on('error', reject)
    zip.on('end', resolve)
    zip.on('entry', (entry) => {
      extractEntry(zip, entry, root).then(() => zip.readEntry(), reject)
    })
    zip.readEntry()
  })
}

/**
 * @param {import('yauzl').ZipFile} zip
 * @param {import('yauzl').Entry} entry
 * @param {string} root
 */
async function extractEntry (zip, entry, root) {
  // the upper 16 bits hold the Unix file mode
  if (((entry.externalFileAttributes >>> 16) & FILE_TYPE_MASK) === SYMLINK) {
    throw new Error(`zip entry is a symlink: ${entry.fileName}`)
  }
  const target = path.resolve(root, entry.fileName)
  if (target !== root && !target.startsWith(root + path.sep)) {
    throw new Error(`zip entry is outside the target folder: ${entry.fileName}`)
  }
  if (entry.fileName.endsWith('/')) {
    await fs.mkdir(target, { recursive: true })
    return
  }
  await fs.mkdir(path.dirname(target), { recursive: true })
  /** @type {import('stream').Readable} */
  const content = await new Promise((resolve, reject) => {
    zip.openReadStream(entry, (err, stream) => err ? reject(err) : resolve(stream))
  })
  await pipeline(content, createWriteStream(target))
}
