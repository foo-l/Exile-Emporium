import { execFileSync } from 'node:child_process'
import path from 'node:path'

// Squirrel.Mac installs an update only if it meets the running app's designated
// requirement, and the default ad-hoc one pins the exact build. Re-sign the app
// bundle with a requirement on its bundle id. Nested code keeps its own default:
// `mac.requirements` would apply to every nested binary, which then fails it.
/** @param {import('app-builder-lib').AfterPackContext} ctx */
export default function (ctx) {
  if (ctx.electronPlatformName !== 'darwin') return
  const app = path.join(ctx.appOutDir, `${ctx.packager.appInfo.productFilename}.app`)
  execFileSync('codesign', [
    '--sign', '-',
    '--force',
    '--preserve-metadata=entitlements,flags,runtime',
    `-r=designated => identifier "${ctx.packager.appInfo.id}"`,
    app
  ], { stdio: 'inherit' })
}
