// @ts-check
import fs from 'node:fs'
import path from 'node:path'

const LICENCE_FILE = /^(licen[cs]e|copying|notice)/i

/**
 * The licence texts of every package that esbuild put into its outputs, as Markdown
 * in the format of Vite's `build.license` file.
 * @param {import('esbuild').Metafile[]} metafiles paths in them are relative to the working directory
 */
export function bundledLicences (metafiles) {
  const dirs = new Set()
  for (const { outputs } of metafiles) {
    for (const { inputs } of Object.values(outputs)) {
      for (const [input, { bytesInOutput }] of Object.entries(inputs)) {
        const dir = input.replaceAll('\\', '/').match(/^(.*node_modules\/(?:@[^/]+\/)?[^/]+)\//)?.[1]
        if (dir && bytesInOutput > 0) dirs.add(dir)
      }
    }
  }

  // an empty set means the metafile changed shape; shipping a heading-only file would hide that
  if (dirs.size === 0) throw new Error('No bundled package found in the esbuild metafiles')

  const sections = new Map()
  for (const dir of dirs) {
    const { name, version, license, author } = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'))
    const files = fs.readdirSync(dir).filter((file) => LICENCE_FILE.test(file)).sort()
    if (files.length === 0 && !license) throw new Error(`${name} ${version} is bundled but has no licence file and no licence in package.json (${dir})`)
    const text = files.length
      ? files.map((file) => fs.readFileSync(path.join(dir, file), 'utf8').trim()).join('\n\n')
      : `The package has no licence file. Its package.json names the licence ${license}${author ? ` and the author ${author.name ?? author}` : ''}.`
    sections.set(`${name}@${version}`, `## ${name} - ${version} (${license})\n\n${text}\n`)
  }

  return [
    '# Licenses\n\nThe app bundles dependencies which contain the following licenses:\n',
    ...[...sections.keys()].sort().map((key) => sections.get(key))
  ].join('\n')
}
