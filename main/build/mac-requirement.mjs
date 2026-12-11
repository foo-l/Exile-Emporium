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
  const id = ctx.packager.appInfo.id
  execFileSync('codesign', [
    '--sign', '-',
    '--force',
    '--preserve-metadata=entitlements,flags,runtime',
    `-r=designated => identifier "${id}"`,
    app
  ], { stdio: 'inherit' })
  verifyRequirement(app, id)
}

// macOS matches the Accessibility permission to the app by this requirement; fail the build if the re-sign did not give it.
export function verifyRequirement(app, id) {
  execFileSync('codesign', ['--verify', '--deep', '--strict', app], { stdio: 'inherit' })
  const out = execFileSync('codesign', ['-d', '-r-', app], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  if (!out.includes(`designated => identifier "${id}"`)) {
    throw new Error(`${app} lacks the designated requirement identifier "${id}":\n${out}`)
  }
}
