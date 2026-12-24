import { execFileSync } from 'node:child_process'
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

if (process.platform === 'darwin') {
  requireCommandLineTools()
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

function buildFor (arch, lipoArch) {
  const nodeGyp = createRequire(import.meta.url).resolve('node-gyp/bin/node-gyp.js')
  execFileSync(process.execPath, [nodeGyp, 'rebuild', `--arch=${arch}`], { cwd: PACKAGE_DIR, stdio: 'inherit' })

  const built = path.join(BUILD_DIR, 'Release/overlay_window.node')
  const archs = execFileSync('lipo', ['-archs', built], { encoding: 'utf8' }).trim()
  if (archs !== lipoArch) throw new Error(`${built} is built for "${archs}", not for ${lipoArch}`)

  // Renamed, not copied: macOS kills a program whose loaded library is written over.
  const prebuild = path.join(PACKAGE_DIR, `prebuilds/darwin-${arch}/electron-overlay-window.node`)
  fs.renameSync(built, prebuild)
  console.log(`electron-overlay-window: patched ${prebuild} (${archs})`)
}
