"use strict";

import { app, dialog, shell, systemPreferences } from "electron";
import { uIOhook } from "uiohook-napi";
import os from "node:os";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";
import { waitUntil } from "@ipc/waitUntil";
import { startServer, eventPipe, server } from "./server";
import { Logger } from "./RemoteLogger";
import { GameWindow } from "./windowing/GameWindow";
import type { GameWindowTarget } from "@ipc/HostEnvironment";
import type { HostConfig } from "@ipc/types";
import { OverlayWindow } from "./windowing/OverlayWindow";
import { GameConfig } from "./host-files/GameConfig";
import { Shortcuts } from "./shortcuts/Shortcuts";
import { AppUpdater } from "./AppUpdater";
import { AppTray } from "./AppTray";
import { OverlayVisibility } from "./windowing/OverlayVisibility";
import { GameLogWatcher } from "./host-files/GameLogWatcher";
import { HttpProxy } from "./proxy";
import { FileWriter } from "./host-files/FileWriter";
import { LootFilterFile } from "./host-files/LootFilterFile";
import { OcrLog } from "./host-files/OcrLog";
import { addPictureRoute } from "./host-files/picture-upload";
import { ensureAccessibilityPermission } from "./platform/AccessibilityPermission";
import {
  hasRestartMark,
  markedRelaunchArgs,
  plainRelaunchArgs,
} from "./platform/restartMark";
import { stopInputHook, stopInputHookOnQuit } from "./platform/stopInputHook";

if (!app.requestSingleInstanceLock()) {
  app.exit();
}

if (process.platform !== "darwin") {
  app.disableHardwareAcceleration();
}
app.enableSandbox();
let tray: AppTray;
// the permission check ends before the logger exists; its line is written once it does
let permissionOutcome: string | undefined;

(async () => {
  if (process.platform === "darwin") {
    const permission = await ensureAccessibilityPermission({
      isTrusted: () => systemPreferences.isTrustedAccessibilityClient(false),
      whenReady: async () => {
        await app.whenReady();
      },
      requestListing: () => {
        systemPreferences.isTrustedAccessibilityClient(true);
      },
      showMessageBox: async (options) => await dialog.showMessageBox(options),
      openSettings: async (url) => {
        await shell.openExternal(url);
      },
      waitUntil,
      restart: () => {
        app.relaunch({ args: markedRelaunchArgs(process.argv) });
        app.quit();
      },
      // a development run is never in Applications; do not hint there
      isInApplicationsFolder: () =>
        !app.isPackaged || app.isInApplicationsFolder(),
      startedAfterRestart: hasRestartMark(process.argv),
    });
    permissionOutcome = permission.outcome;
    if (!permission.granted) {
      console.warn(`${permission.outcome}, exiting`);
      app.quit();
      return;
    }
    console.log("Accessibility permission granted, starting app");
  }

  // The Accessibility prompt above can outlast Electron's start-up, and a
  // "ready" listener added after the event has fired never runs.
  await app.whenReady().then(async () => {
    tray = new AppTray(eventPipe);
    const logger = new Logger(eventPipe);
    if (permissionOutcome) logger.write(permissionOutcome);
    const gameConfig = new GameConfig(eventPipe, logger);
    const poeWindow = new GameWindow();
    const appUpdater = new AppUpdater(eventPipe, logger);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const _httpProxy = new HttpProxy(server, logger);
    const fileWriter = new FileWriter(eventPipe, logger);
    const lootFilterFile = new LootFilterFile(eventPipe);
    const gameLogWatcher = new GameLogWatcher(eventPipe, logger, fileWriter);

    if (process.env.VITE_DEV_SERVER_URL) {
      try {
        // loaded here only: production builds leave this branch out
        const { installExtension, VUEJS_DEVTOOLS } = await import(
          "electron-devtools-installer"
        );
        await installExtension(VUEJS_DEVTOOLS);
        logger.write("info Vue Devtools installed");
      } catch (error) {
        logger.write(`error installing Vue Devtools: ${error}`);
        console.log(`error installing Vue Devtools: ${error}`);
      }
    }
    process.addListener("uncaughtException", (err) => {
      logger.write(`error [uncaughtException] ${err.message}, ${err.stack}`);
    });
    process.addListener("unhandledRejection", (reason) => {
      logger.write(`error [unhandledRejection] ${(reason as Error).stack}`);
    });

    // fixes(linux): window is black instead of transparent
    await delay(process.platform === "linux" ? 1000 : 0);

    const overlay = new OverlayWindow(eventPipe, logger, poeWindow);
    // eslint-disable-next-line no-new
    new OverlayVisibility(eventPipe, overlay, gameConfig, logger);
    const ocrLog = new OcrLog(
      path.join(app.getPath("userData"), "apt-data", "ocr-log"),
      eventPipe,
      logger,
    );
    const shortcuts = await Shortcuts.create(
      logger,
      overlay,
      poeWindow,
      gameConfig,
      eventPipe,
      { ocrLog },
    );
    addPictureRoute(server, (picture) => shortcuts.readPastedPicture(picture));
    const logGameWindowTarget = (target: GameWindowTarget) => {
      gameLogWatcher.setCloudGame(target.cloudProvider !== undefined);
      if (target.resolution === "detected") {
        const provider = target.cloudProvider ? " through GeForce NOW" : "";
        if (target.gameVersion === "poe1") {
          logger.write(
            "warn [GameWindow] Detected a Path of Exile 1 window. This fork still uses Path of Exile 2 parsing and pricing data; detection only selects the window.",
          );
        } else {
          logger.write(
            `info [GameWindow] Auto-detected Path of Exile 2${provider}`,
          );
        }
      } else if (target.resolution === "ambiguous") {
        logger.write(
          "warn [GameWindow] Multiple game windows were found; using the Path of Exile 2 default. Set a window title in General settings to choose another window.",
        );
      } else if (target.resolution === "fallback") {
        logger.write(
          poeWindow.isTracking
            ? "warn [GameWindow] No supported game window was detected; using the Path of Exile 2 default."
            : target.cloudProvider
              ? "info [GameWindow] GeForce NOW is open without a game; Exile Emporium attaches when the game starts."
              : "info [GameWindow] No supported game window is open yet; Exile Emporium attaches when one opens.",
        );
      } else if (target.resolution === "permission-required") {
        logger.write(
          target.cloudProvider
            ? `info [GameWindow] macOS Screen Recording permission is not granted, so window titles were not read. GeForce NOW is running; using its window title "${target.title}".`
            : "info [GameWindow] macOS Screen Recording permission is not granted; automatic window detection was skipped without prompting. Using the Path of Exile 2 default. After granting permission, restart Exile Emporium to detect and attach to the game window.",
        );
      } else if (target.resolution === "unavailable") {
        logger.write(
          "warn [GameWindow] Window detection is unavailable in this session; using the Path of Exile 2 default. Set a window title in General settings to choose another window.",
        );
      }
    };
    poeWindow.on("target-change", logGameWindowTarget);
    poeWindow.on("restart-needed", () => {
      // a later start must not carry the mark of the permission dialog
      app.relaunch({ args: plainRelaunchArgs(process.argv) });
      app.quit();
    });
    const applyHostConfig = async (cfg: HostConfig) => {
      const target = await overlay.updateOpts(
        cfg.overlayKey,
        cfg.windowTitle,
        cfg.hideOverlayOnBlur,
        cfg.screenOcrEnabled,
      );
      logGameWindowTarget(target);
      // not waited for: a slow drive must not hold back the other settings
      void lootFilterFile.update(cfg.lootFilterPath);
      ocrLog.enabled = cfg.screenOcrEnabled && cfg.screenOcrLog;
      // updateActions reserves the chord with the game's show-mods key
      await gameConfig.readConfig(cfg.gameConfig ?? "");
      shortcuts.updateActions(
        cfg.shortcuts,
        cfg.stashScroll,
        cfg.logKeys,
        cfg.language,
        cfg.itemCopyMode,
        cfg.screenOcrEnabled,
        cfg.screenOcrLanguage,
        cfg.chatKey,
        cfg.consoleStream,
      );
      shortcuts.updateDelay(cfg.clipboardReadDelay);
      await gameLogWatcher.restart(cfg.clientLog ?? "", cfg.readClientLog);
      appUpdater.checkAtStartup();
      tray.overlayKey = cfg.overlayKey;
      fileWriter.restart(cfg.libraryAlpha, cfg.libraryOutputPath);
    };
    // One config at a time, in the order they arrive: applying one waits
    // on window detection and on the game's config file.
    let hostConfigApplied: Promise<unknown> = Promise.resolve();
    eventPipe.onEventAnyClient(
      "CLIENT->MAIN::update-host-config",
      async (cfg) => {
        const applied = hostConfigApplied.then(async () => {
          await applyHostConfig(cfg);
        });
        // a failure is reported through `applied`; later configs still apply
        hostConfigApplied = applied.catch(() => {});
        await applied;
      },
    );
    stopInputHookOnQuit(app, uIOhook, logger);
    uIOhook.start();
    console.log("uIOhook started");
    const port = await startServer(appUpdater, logger);
    // TODO: move up (currently crashes)
    logger.write(`info ${os.type()} ${os.release()} / v${app.getVersion()}`);
    overlay.loadAppPage(port);
    tray.serverPort = port;
  });
})().catch((error: unknown) => {
  // a start that fails must not leave an app with nothing on screen
  dialog.showErrorBox(
    "Exile Emporium could not start",
    error instanceof Error ? (error.stack ?? error.message) : String(error),
  );
  // the start can fail after the hook has started; app.exit emits no will-quit
  stopInputHook(uIOhook, {
    write: (line) => {
      console.error(line);
    },
  });
  app.exit(1);
});
