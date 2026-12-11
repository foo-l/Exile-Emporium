// Starts the unpacked app that electron-builder left in `dist` (win-unpacked,
// linux-unpacked, mac-universal) and checks that it comes up: the overlay page
// loads and renders, the log has the line with the operating system and the
// version, and no unexpected error line. The files users download (installer,
// portable exe, AppImage, dmg) are not started.
// Usage: node build/start-test.mjs [folder with the unpacked app, default dist]
// CI runs it on Windows and Linux. On macOS the app first waits in a dialog
// for the Accessibility permission: run it from a terminal that has it.
import { spawn, spawnSync } from 'node:child_process'
import fs from 'node:fs'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'

const START_TIMEOUT_MS = 90_000
const PAGE_ANSWER_TIMEOUT_MS = 15_000
// shortcut: once the interface is up, a log that stays unchanged this long counts
// as complete; wait for a line instead when the app logs that it applied the settings.
const QUIET_MS = 5_000

// Log lines that start with "error" and say nothing about the package.
// Any other line that starts with "error" fails the test.
const ALLOWED_ERRORS = [
  {
    // src/host-files/GameConfig.ts looks for poe2_production_Config.ini
    start: 'error [GameConfig] Failed to find game configuration file in the default location.',
    reason: 'the game is not installed on this machine'
  },
  {
    // src/proxy.ts: the request left the app and failed on the network
    start: 'error [proxy] ',
    reason: 'a trade or price site could not be reached'
  }
]

const main = path.join(import.meta.dirname, '..')
const dist = path.resolve(process.argv[2] ?? path.join(main, 'dist'))
const { name, version } = JSON.parse(fs.readFileSync(path.join(main, 'package.json'), 'utf8'))
const product = /^productName:\s*["']?(.+?)["']?\s*$/m
  .exec(fs.readFileSync(path.join(main, 'electron-builder.yml'), 'utf8'))?.[1]
// electron-builder names the Linux executable after the package, the others after the product
const executable = {
  win32: path.join(dist, 'win-unpacked', `${product}.exe`),
  linux: path.join(dist, 'linux-unpacked', name.toLowerCase()),
  darwin: path.join(dist, 'mac-universal', `${product}.app`, 'Contents', 'MacOS', product)
}[process.platform]

let failed = false
function check (ok, text) {
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${text}`)
  failed ||= !ok
}

function freePort () {
  return new Promise((resolve, reject) => {
    const server = net.createServer().once('error', reject).listen(0, '127.0.0.1', () => {
      const { port } = server.address()
      server.close(() => resolve(port))
    })
  })
}

// Runs inside the overlay page. The server answers only its own page, which
// holds the session cookie, so the log is read from there.
async function readPage () {
  const config = await (await fetch('/config')).json()
  const socket = new WebSocket(`ws://${location.host}/events`)
  // the first message on this socket is the log so far
  const log = await new Promise((resolve, reject) => {
    socket.onmessage = (e) => resolve(JSON.parse(e.data).payload.message)
    socket.onerror = () => reject(new Error('no connection to /events'))
  })
  socket.close()
  return {
    title: document.title,
    rendered: document.querySelector('#app')?.childElementCount > 0,
    version: config.version,
    log
  }
}

/** Runs `fn` in the page behind a debugging address and returns its result. */
async function evaluateInPage (debuggerUrl, fn) {
  const socket = new WebSocket(debuggerUrl)
  try {
    const { result, error } = await Promise.race([
      new Promise((resolve, reject) => {
        socket.onopen = () => socket.send(JSON.stringify({
          id: 1,
          method: 'Runtime.evaluate',
          params: { expression: `(${fn})()`, awaitPromise: true, returnByValue: true }
        }))
        socket.onmessage = (e) => resolve(JSON.parse(e.data))
        socket.onerror = socket.onclose = () => reject(new Error('the debugging connection closed'))
      }),
      sleep(PAGE_ANSWER_TIMEOUT_MS, undefined, { ref: false }).then(() => {
        throw new Error('the page did not answer')
      })
    ])
    const thrown = error?.message ?? result.exceptionDetails?.exception?.description ?? result.exceptionDetails?.text
    if (thrown) throw new Error(`the page could not be read: ${thrown}`)
    return result.result.value
  } finally {
    socket.close()
  }
}

if (!executable || !fs.existsSync(executable)) {
  throw new Error(`No unpacked app at ${executable}. Run npm run package in main first.`)
}

// A fresh settings folder, so that a real one is never read or changed. It
// already holds apt-data: without it src/host-files/ConfigStore.ts would copy
// upstream's settings folder, if this machine has one, and start with it.
const userData = fs.mkdtempSync(path.join(os.tmpdir(), 'start-test-'))
fs.mkdirSync(path.join(userData, 'apt-data'))
const [port, debugPort] = await Promise.all([freePort(), freePort()])
const pageUrl = `http://localhost:${port}/index.html`
console.log(`starting ${path.relative(dist, executable)}, expecting v${version} at ${pageUrl}`)

let exit
const app = spawn(executable, [
  `--listen=127.0.0.1:${port}`,
  `--remote-debugging-port=${debugPort}`,
  '--no-updates',
  `--user-data-dir=${userData}`
], {
  stdio: ['ignore', 'inherit', 'inherit'],
  // its own process group, so that the helper processes can be stopped with it
  detached: process.platform !== 'win32'
})
app.once('exit', (code, signal) => { exit = `exit ${signal ?? code}` })
app.once('error', (err) => { exit = err.message })

function stopApp () {
  if (app.pid === undefined) return
  if (process.platform === 'win32') {
    spawnSync('taskkill', ['/pid', `${app.pid}`, '/T', '/F'], { stdio: 'ignore' })
  } else {
    try {
      process.kill(-app.pid, 'SIGKILL')
    } catch {
      // the process group is already gone
    }
  }
}
for (const signal of ['SIGINT', 'SIGTERM']) {
  process.once(signal, () => {
    stopApp()
    process.exit(1)
  })
}

const deadline = Date.now() + START_TIMEOUT_MS
/** Calls `read` once a second until it returns a value. */
async function waitUntil (what, read) {
  let problem = ''
  while (Date.now() < deadline) {
    if (exit !== undefined) throw new Error(`the app stopped (${exit}) before ${what}`)
    try {
      const value = await read()
      if (value) return value
    } catch (err) {
      problem = `: ${err.message}`
    }
    await sleep(1000)
  }
  const hint = process.platform === 'darwin' ? ' (on macOS the app first waits for the Accessibility permission)' : ''
  throw new Error(`not within ${START_TIMEOUT_MS / 1000} s: ${what}${problem}${hint}`)
}

let page
let problem
try {
  const target = await waitUntil('the overlay page loaded', async () => {
    // a port that accepts the connection and never answers must not outlast the deadline
    const targets = await (await fetch(`http://127.0.0.1:${debugPort}/json`, { signal: AbortSignal.timeout(5_000) })).json()
    return targets.find((target) => target.type === 'page' && target.url === pageUrl)
  })
  await waitUntil('the interface rendered', async () => {
    page = await evaluateInPage(target.webSocketDebuggerUrl, readPage)
    return page.rendered
  })
  // Once it is up, the interface sends its settings to the main process, which logs what it finds.
  let quietSince = Date.now()
  while (Date.now() - quietSince < QUIET_MS && Date.now() < deadline) {
    await sleep(1000)
    const next = await evaluateInPage(target.webSocketDebuggerUrl, readPage)
    if (next.log !== page.log) quietSince = Date.now()
    page = next
  }
} catch (err) {
  problem = err.message
} finally {
  stopApp()
  try {
    fs.rmSync(userData, { recursive: true, force: true, maxRetries: 10, retryDelay: 300 })
  } catch (err) {
    console.log(`note: the temporary settings folder ${userData} was not removed: ${err.message}`)
  }
}

if (page) console.log(`--- log of the app ---\n${page.log.trimEnd()}\n--- checks ---`)
if (problem) {
  check(false, problem)
} else {
  // a log line is "[time] level [tag] text"
  const lines = page.log.split('\n').map((line) => line.replace(/^\[[^\]]*\] /, ''))
  const errors = lines.filter((line) => line.startsWith('error'))
  const allowed = (line) => ALLOWED_ERRORS.find(({ start }) => line.startsWith(start))
  const unexpected = errors.filter((line) => !allowed(line))

  check(page.title !== '', `the overlay page loaded and rendered, title "${page.title}"`)
  check(
    lines.some((line) => line.startsWith(`info ${os.type()} `) && line.endsWith(` / v${version}`)),
    `the log has the line "info ${os.type()} <release> / v${version}"`
  )
  check(page.version === version, `/config answers with version ${page.version}, main/package.json has ${version}`)
  check(unexpected.length === 0, `no unexpected error line in the log (${errors.length - unexpected.length} allowed)`)
  for (const line of errors) {
    console.log(`     ${allowed(line) ? `allowed, ${allowed(line).reason}` : 'unexpected'}: ${line}`)
  }
}

// exit only after the last line is written: the app may still hold this process open
process.stdout.write(`start test ${failed ? 'FAILED' : 'passed'}\n`, () => process.exit(failed ? 1 : 0))
