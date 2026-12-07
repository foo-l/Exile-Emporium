import child_process from 'child_process'
import electron from 'electron'
import esbuild from 'esbuild'
import { createHash } from 'crypto'
import extract from 'extract-zip'
import fs from 'fs/promises'
import os from 'os'
import path from 'path'

const isDev = !process.argv.includes('--prod')
const OCR_ARCHIVE_URL = 'https://github.com/SnosMe/awakened-poe-trade/releases/download/v3.20.10007/cv-ocr.zip'
const OCR_ARCHIVE_SHA256 = '56411068510acb1c666c7a6a74bfa6d1d27ebff2b4f305047c96ef9c1e7fc330'
const ocrAssetsDir = path.resolve('build/cv-ocr')

await prepareOcrAssets()

async function prepareOcrAssets () {
  const markerPath = path.join(ocrAssetsDir, '.ee2-source-sha256')
  if (await fs.readFile(markerPath, 'utf8').then((value) => value.trim()).catch(() => '') === OCR_ARCHIVE_SHA256) return

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ee2-ocr-'))
  try {
    const response = await fetch(OCR_ARCHIVE_URL)
    if (!response.ok) throw new Error(`OCR asset download failed (${response.status})`)
    const archive = Buffer.from(await response.arrayBuffer())
    const digest = createHash('sha256').update(archive).digest('hex')
    if (digest !== OCR_ARCHIVE_SHA256) throw new Error('OCR asset checksum did not match')

    const archivePath = path.join(tempDir, 'cv-ocr.zip')
    await fs.writeFile(archivePath, archive)
    await extract(archivePath, { dir: tempDir })

    await fs.rm(ocrAssetsDir, { recursive: true, force: true })
    await fs.cp(path.join(tempDir, 'cv-ocr'), ocrAssetsDir, { recursive: true })
    const licenseDir = path.join(ocrAssetsDir, 'licenses')
    await fs.mkdir(licenseDir, { recursive: true })
    await fs.copyFile('third-party-licenses/LICENSE-Apache-2.0.txt', path.join(licenseDir, 'LICENSE-Apache-2.0.txt'))
    await fs.copyFile('third-party-licenses/LICENSE-Awakened-PoE-Trade-MIT.txt', path.join(licenseDir, 'LICENSE-Awakened-PoE-Trade-MIT.txt'))
    await fs.writeFile(markerPath, OCR_ARCHIVE_SHA256)
    await fs.writeFile(path.join(ocrAssetsDir, 'THIRD_PARTY_NOTICES.md'), [
      'OCR assets from Awakened PoE Trade release v3.20.10007 (`cv-ocr.zip`).',
      `SHA-256: ${OCR_ARCHIVE_SHA256}`,
      'Tesseract OCR and its language data and OpenCV are distributed under Apache-2.0; see `licenses/LICENSE-Apache-2.0.txt`.',
      'Awakened PoE Trade is distributed under MIT; see `licenses/LICENSE-Awakened-PoE-Trade-MIT.txt`.',
    ].join('\n\n'))
  } catch (error) {
    throw new Error('Could not prepare bundled OCR data. Check network access and retry the build.', { cause: error })
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true })
  }
}

const electronRunner = (() => {
  let handle = null
  return {
    restart () {
      console.info('Restarting Electron process.')

      if (handle) handle.kill()
      handle = child_process.spawn(electron, ['.'], {
        stdio: 'inherit'
      })
    }
  }
})()

const visionBuild = await esbuild.build({
  entryPoints: ['src/vision/link-worker.ts'],
  bundle: true,
  platform: 'node',
  outfile: 'dist/vision.js'
})

const mainContext = await esbuild.context({
  entryPoints: ['src/main.ts'],
  bundle: true,
  minify: !isDev,
  platform: 'node',
  external: ['electron', 'uiohook-napi', 'electron-overlay-window'],
  outfile: 'dist/main.js',
  define: {
    'process.env.STATIC': (isDev) ? '"../build/icons"' : '"."',
    'process.env.VITE_DEV_SERVER_URL': (isDev) ? '"http://localhost:5173"' : 'null'
  },
  plugins: (isDev) ? [{
    name: 'electron-runner',
    setup (build) {
      build.onEnd((result) => {
        if (!result.errors.length) electronRunner.restart()
      })
    }
  }] : []
})

if (isDev) {
  await mainContext.watch()
} else {
  await mainContext.rebuild()
  mainContext.dispose()
}
