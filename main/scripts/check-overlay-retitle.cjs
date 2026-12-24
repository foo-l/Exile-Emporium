// Manual check for macOS: npm run check:overlay-retitle
//
// Does the overlay library (with build/electron-overlay-window+5.0.1.patch)
// follow a GeForce NOW window whose title changes when a session starts or ends?
// It opens stand-in windows from a second process and TAKES THE FOCUS FOR ABOUT
// 17 SECONDS: do not click or type meanwhile. The terminal needs the
// Accessibility permission. Exits with 1 when the library's events differ.
const { spawn } = require("node:child_process");
const os = require("node:os");
const path = require("node:path");
const readline = require("node:readline");
const { app, BrowserWindow, systemPreferences } = require("electron");

const GAME = "Path of Exile 2 on GeForce NOW";
const LAUNCHER = "GeForce NOW";
const STAND_IN = "--stand-in";
const START_MS = 1500;
const STEP_MS = 2200;

let first;
// `run` happens in the stand-in process, `expect` is checked in the host.
const STEPS = [
  {
    name: "a window with the game's title opens",
    run: () => (first = open(GAME, 40)),
    expect: "attach focus",
  },
  {
    name: "the session ends: the window gets the launcher's title",
    run: () => first.setTitle(LAUNCHER),
    expect: "blur detach",
  },
  {
    name: "a window without a title opens",
    run: () => open("", 380),
    expect: "",
  },
  {
    name: "the launcher's window is focused",
    run: () => first.focus(),
    expect: "",
  },
  {
    name: "a session starts: the same window gets the game's title",
    run: () => first.setTitle(GAME),
    expect: "attach focus",
  },
  {
    name: "the session ends again",
    run: () => first.setTitle(LAUNCHER),
    expect: "blur detach",
  },
  {
    name: "a new window with the game's title opens",
    run: () => open(GAME, 740),
    expect: "attach focus",
  },
];

function open(title, x) {
  const window = new BrowserWindow({ x, y: 120, width: 320, height: 210 });
  window.setTitle(title);
  app.focus({ steal: true });
  window.focus();
  return window;
}

function runStandIn() {
  const lines = readline.createInterface({ input: process.stdin });
  lines.on("line", (index) => STEPS[Number(index)].run());
  lines.on("close", () => app.exit(0));
}

async function runHost() {
  if (process.platform !== "darwin") {
    throw new Error("This check is for macOS only.");
  }
  if (!systemPreferences.isTrustedAccessibilityClient(false)) {
    throw new Error("Give this terminal the Accessibility permission first.");
  }
  const {
    OverlayController,
    OVERLAY_WINDOW_OPTS,
  } = require("electron-overlay-window");
  app.dock.hide();

  let events = [];
  for (const name of ["attach", "focus", "blur", "detach"]) {
    OverlayController.events.on(name, (e) => {
      events.push(name);
      const at =
        name === "attach" ? ` ${e.x},${e.y} ${e.width}x${e.height}` : "";
      console.log(`    ${name}${at}`);
    });
  }
  const overlay = new BrowserWindow({ ...OVERLAY_WINDOW_OPTS });
  OverlayController.attachByTitle(overlay, GAME, { hasTitleBarOnMac: true });

  const standIn = spawn(process.execPath, [__filename, STAND_IN], {
    stdio: ["pipe", "ignore", "inherit"],
  });
  await sleep(START_MS);

  let failed = 0;
  for (const [index, step] of STEPS.entries()) {
    events = [];
    console.log(`${index}. ${step.name}`);
    standIn.stdin.write(`${index}\n`);
    await sleep(STEP_MS);
    // the library can report one attach twice, from its two threads
    const seen = events.join(" ").replace(/^(attach focus )+(?=attach)/, "");
    if (seen !== step.expect) {
      failed += 1;
      console.log(`    FAILED: expected "${step.expect}", got "${seen}"`);
    }
  }
  standIn.stdin.end();
  console.log(failed ? `FAILED: ${failed} steps` : "PASSED");
  return failed ? 1 : 0;
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const isStandIn = process.argv.includes(STAND_IN);
app.setPath(
  "userData",
  path.join(os.tmpdir(), `overlay-retitle-${isStandIn ? "stand-in" : "host"}`),
);
app.whenReady().then(async () => {
  if (isStandIn) {
    runStandIn();
    return;
  }
  app.exit(
    await runHost().catch((error) => {
      console.error(error.message);
      return 1;
    }),
  );
});
