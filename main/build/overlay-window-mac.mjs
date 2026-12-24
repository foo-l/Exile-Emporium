import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'

// electron-overlay-window ships compiled binaries, so its patch
// (electron-overlay-window+5.0.1.patch) has no effect until they are compiled
// again. `postinstall` runs this after patch-package; only macOS code is patched.
const PACKAGE_DIR = path.resolve(import.meta.dirname, '../node_modules/electron-overlay-window')
const BUILD_DIR = path.join(PACKAGE_DIR, 'build')
// node-gyp's name of each architecture, and lipo's
const ARCHS = { arm64: 'arm64', x64: 'x86_64' }
// Kept between installs, one folder for each Node version
const HEADERS_DIR = path.resolve(import.meta.dirname, `../node_modules/.cache/node-headers-${process.version}`)

if (process.platform === 'darwin') {
  requireCommandLineTools()
  await fetchNodeHeaders()
  try {
    for (const [arch, lipoArch] of Object.entries(ARCHS)) buildFor(arch, lipoArch)
  } finally {
    // node-gyp-build prefers build/Release, which has one architecture only
    fs.rmSync(BUILD_DIR, { recursive: true, force: true })
  }
}

function requireCommandLineTools () {
  try {
    execFileSync('xcode-select', ['-p'], { stdio: 'ignore' })
  } catch {
    throw new Error('electron-overlay-window is compiled on macOS and needs the Xcode command line tools. Run "xcode-select --install", then npm install again.')
  }
}

// node-gyp downloads Node's headers itself, but cannot unpack them with the
// tar that package.json's `overrides` pins ("extract needs input or file"). So
// they are fetched here, checked against Node's own list of hashes and
// unpacked with the system's tar.
async function fetchNodeHeaders () {
  if (fs.existsSync(path.join(HEADERS_DIR, 'include/node/common.gypi'))) return
  const url = process.release.headersUrl
  const name = path.basename(url)
  const archive = Buffer.from(await download(url).then((res) => res.arrayBuffer()))
  const hashes = await download(new URL('SHASUMS256.txt', url)).then((res) => res.text())
  const hash = createHash('sha256').update(archive).digest('hex')
  if (!hashes.split('\n').includes(`${hash}  ${name}`)) {
    throw new Error(`${url} does not have the hash that SHASUMS256.txt lists for it`)
  }
  fs.rmSync(HEADERS_DIR, { recursive: true, force: true })
  fs.mkdirSync(HEADERS_DIR, { recursive: true })
  const file = path.join(HEADERS_DIR, name)
  fs.writeFileSync(file, archive)
  execFileSync('tar', ['-xzf', file, '-C', HEADERS_DIR, '--strip-components=1'])
  fs.rmSync(file)
}

async function download (url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url} answered ${res.status}; electron-overlay-window needs Node's headers to be compiled`)
  return res
}

function buildFor (arch, lipoArch) {
  const nodeGyp = createRequire(import.meta.url).resolve('node-gyp/bin/node-gyp.js')
  execFileSync(process.execPath, [nodeGyp, 'rebuild', `--arch=${arch}`, `--nodedir=${HEADERS_DIR}`], { cwd: PACKAGE_DIR, stdio: 'inherit' })

  const built = path.join(BUILD_DIR, 'Release/overlay_window.node')
  const archs = execFileSync('lipo', ['-archs', built], { encoding: 'utf8' }).trim()
  if (archs !== lipoArch) throw new Error(`${built} is built for "${archs}", not for ${lipoArch}`)

  // Renamed, not copied: macOS kills a program whose loaded library is written over.
  const prebuild = path.join(PACKAGE_DIR, `prebuilds/darwin-${arch}/electron-overlay-window.node`)
  fs.renameSync(built, prebuild)
  console.log(`electron-overlay-window: patched ${prebuild} (${archs})`)
}
