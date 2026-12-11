import fs from 'node:fs'
import path from 'node:path'

/**
 * electron-builder `afterPack` hook. electron-builder only warns when an
 * `extraResources` source is missing; this fails the package instead.
 * @param {import('app-builder-lib').AfterPackContext} ctx
 */
export default function (ctx) {
  const resources = ctx.packager.getResourcesDir(ctx.appOutDir)
  const missing = ctx.packager.config.extraResources
    .map((entry) => entry.to)
    .filter((to) => !fs.existsSync(path.join(resources, to)))
  if (missing.length > 0) {
    throw new Error(`Missing in ${resources}: ${missing.join(', ')}. Run npm run build in main and renderer before packaging.`)
  }
}
