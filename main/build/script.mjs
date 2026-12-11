// @ts-check
import child_process from 'child_process'
import electron from 'electron'
import esbuild from 'esbuild'
import { createHash } from 'crypto'
import fs from 'fs/promises'
import os from 'os'
import path from 'path'
import { bundledLicences } from './licenses.mjs'
import { unzip } from './unzip.mjs'

const isDev = !process.argv.includes('--prod')
const OCR_ARCHIVE_URL = 'https://github.com/SnosMe/awakened-poe-trade/releases/download/v3.20.10007/cv-ocr.zip'
const OCR_ARCHIVE_SHA256 = '56411068510acb1c666c7a6a74bfa6d1d27ebff2b4f305047c96ef9c1e7fc330'
const OCR_LANGUAGE_CONFIG = JSON.parse(await fs.readFile('ocr-languages.json', 'utf8'))
const OCR_MODEL_BASE_URL = `https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/${OCR_LANGUAGE_CONFIG.revision}`
const OCR_LANGUAGE_CONFIG_SHA256 = createHash('sha256').update(JSON.stringify(OCR_LANGUAGE_CONFIG)).digest('hex')
const OCR_ASSET_MARKER = `${OCR_ARCHIVE_SHA256}\n${OCR_LANGUAGE_CONFIG_SHA256}`
const ocrAssetsDir = path.resolve('build/cv-ocr')

await prepareOcrAssets()

async function prepareOcrAssets () {
  const markerPath = path.join(ocrAssetsDir, '.ee2-source-sha256')
  if (await fs.readFile(markerPath, 'utf8').then((value) => value.trim()).catch(() => '') === OCR_ASSET_MARKER) return

  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), 'ee2-ocr-'))
  try {
    const response = await fetch(OCR_ARCHIVE_URL)
    if (!response.ok) throw new Error(`OCR asset download failed (${response.status})`)
    const archive = Buffer.from(await response.arrayBuffer())
    const digest = createHash('sha256').update(archive).digest('hex')
    if (digest !== OCR_ARCHIVE_SHA256) throw new Error('OCR asset checksum did not match')

    await unzip(archive, tempDir)

    await fs.rm(ocrAssetsDir, { recursive: true, force: true })
    await fs.cp(path.join(tempDir, 'cv-ocr'), ocrAssetsDir, { recursive: true })
    for (const [model, expectedSha256] of Object.entries(OCR_LANGUAGE_CONFIG.sha256)) {
      const response = await fetch(`${OCR_MODEL_BASE_URL}/${model}.traineddata`)
      if (!response.ok) throw new Error(`OCR model download failed for ${model} (${response.status})`)
      const data = Buffer.from(await response.arrayBuffer())
      const digest = createHash('sha256').update(data).digest('hex')
      if (digest !== expectedSha256) throw new Error(`OCR model checksum did not match for ${model}`)
      await fs.writeFile(path.join(ocrAssetsDir, `${model}.traineddata`), data)
    }
    const licenseDir = path.join(ocrAssetsDir, 'licenses')
    await fs.mkdir(licenseDir, { recursive: true })
    await fs.copyFile('ocr-languages.json', path.join(ocrAssetsDir, 'OCR_LANGUAGES.json'))
    await fs.copyFile('third-party-licenses/LICENSE-Apache-2.0.txt', path.join(licenseDir, 'LICENSE-Apache-2.0.txt'))
    await fs.copyFile('third-party-licenses/LICENSE-Awakened-PoE-Trade-MIT.txt', path.join(licenseDir, 'LICENSE-Awakened-PoE-Trade-MIT.txt'))
    await fs.writeFile(markerPath, OCR_ASSET_MARKER)
    await fs.writeFile(path.join(ocrAssetsDir, 'THIRD_PARTY_NOTICES.md'), [
      'OCR assets from Awakened PoE Trade release v3.20.10007 (`cv-ocr.zip`).',
      `SHA-256: ${OCR_ARCHIVE_SHA256}`,
      `Tesseract language models from tessdata_fast commit ${OCR_LANGUAGE_CONFIG.revision}; model SHA-256 values are recorded in OCR_LANGUAGES.json.`,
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
  /** @type {child_process.ChildProcess | null} */
  let handle = null
  return {
    restart () {
      console.info('Restarting Electron process.')

      if (handle) handle.kill()
      const args = ['.']
      if (process.platform === 'linux') {
        args.unshift('--ozone-platform', 'x11')
      }
      handle = child_process.spawn(String(electron), args, {
        stdio: 'inherit'
      })
    }
  }
})()

const visionBuild = await esbuild.build({
  entryPoints: ['src/vision/link-worker.ts'],
  bundle: true,
  platform: 'node',
  outfile: 'dist/vision.js',
  metafile: true
})

const mainContext = await esbuild.context({
  entryPoints: ['src/main.ts'],
  bundle: true,
  minify: !isDev,
  platform: 'node',
  external: ['electron', 'uiohook-napi', 'electron-overlay-window'],
  outfile: 'dist/main.js',
  metafile: true,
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
  const mainBuild = await mainContext.rebuild()
  mainContext.dispose()
  // electron-builder ships it in resources/licenses
  await fs.writeFile('dist/licenses.md', bundledLicences([visionBuild.metafile, mainBuild.metafile]))
}
