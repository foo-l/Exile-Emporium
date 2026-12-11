// @ts-check
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import esbuild from 'esbuild'
import { bundledLicences } from './licenses.mjs'

/** @param {string} file */
function nearestPackage (file) {
  for (let dir = path.dirname(file); dir !== path.dirname(dir); dir = path.dirname(dir)) {
    const pkgFile = path.join(dir, 'package.json')
    if (!fs.existsSync(pkgFile)) continue
    const { name, version } = JSON.parse(fs.readFileSync(pkgFile, 'utf8'))
    if (name && version) return { name, version }
  }
  throw new Error(`no package.json above ${file}`)
}

/** @param {string} text @param {string} heading */
function sectionText (text, heading) {
  const start = text.indexOf(`\n${heading}`)
  if (start === -1) return ''
  return text.slice(text.indexOf('\n', start + 1)).split('\n## ')[0].trim()
}

test('the licence file of main.js and vision.js has a text for every bundled package', async () => {
  // the entry points and externals of build/script.mjs
  const { metafile } = await esbuild.build({
    entryPoints: ['src/main.ts', 'src/vision/link-worker.ts'],
    bundle: true,
    platform: 'node',
    external: ['electron', 'uiohook-napi', 'electron-overlay-window'],
    outdir: 'dist',
    write: false,
    metafile: true,
    logLevel: 'silent'
  })
  const text = bundledLicences([metafile])

  const bundled = new Set()
  for (const { inputs } of Object.values(metafile.outputs)) {
    for (const [input, { bytesInOutput }] of Object.entries(inputs)) {
      if (input.includes('node_modules/') && bytesInOutput > 0) {
        const { name, version } = nearestPackage(input)
        bundled.add(`## ${name} - ${version} (`)
      }
    }
  }
  assert.ok(bundled.size > 30, `only ${bundled.size} bundled packages found`)
  for (const heading of bundled) {
    assert.ok(sectionText(text, heading), `missing or empty: ${heading}`)
  }
})

test('the renderer licence file lists the packages that its CSS imports', (t) => {
  const rendererDir = path.resolve('../renderer')
  const licenceFile = path.join(rendererDir, 'dist/licenses.md')
  if (!fs.existsSync(licenceFile)) return t.skip('build the renderer first')
  const text = fs.readFileSync(licenceFile, 'utf8')

  const packages = new Set()
  const srcDir = path.join(rendererDir, 'src')
  for (const file of fs.readdirSync(srcDir, { recursive: true, encoding: 'utf8' })) {
    if (!/\.(css|vue)$/.test(file)) continue
    const source = fs.readFileSync(path.join(srcDir, file), 'utf8')
    if (source.includes('@tailwind ')) packages.add('tailwindcss')
    for (const [, specifier] of source.matchAll(/@import\s+(?:url\()?["']([^"']+)["']/g)) {
      if (/^(\.|\/|@\/)/.test(specifier)) continue
      packages.add(specifier.split('/').slice(0, specifier.startsWith('@') ? 2 : 1).join('/'))
    }
  }
  assert.ok(packages.size > 0, 'no CSS package imports found in renderer/src')
  for (const name of packages) {
    assert.match(text, new RegExp(`^## ${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')} - .+\\n\\n\\S`, 'm'), `missing or empty: ${name}`)
  }
})
