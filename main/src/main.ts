"use strict";

import { app, dialog, shell, systemPreferences } from "electron";
import { uIOhook } from "uiohook-napi";
import os from "node:os";
import { waitUntil } from "../../ipc/waitUntil";
import { startServer, eventPipe, server } from "./server";
import { Logger } from "./RemoteLogger";
import { GameWindow } from "./windowing/GameWindow";
import type { GameWindowTarget } from "../../ipc/HostEnvironment";
import { OverlayWindow } from "./windowing/OverlayWindow";
import { GameConfig } from "./host-files/GameConfig";
import { Shortcuts } from "./shortcuts/Shortcuts";
import { AppUpdater } from "./AppUpdater";
import { AppTray } from "./AppTray";
import { OverlayVisibility } from "./windowing/OverlayVisibility";
import { GameLogWatcher } from "./host-files/GameLogWatcher";
import { HttpProxy } from "./proxy";
import { installExtension, VUEJS_DEVTOOLS } from "electron-devtools-installer";
import { FileWriter } from "./host-files/FileWriter";

if (!app.requestSingleInstanceLock()) {
  app.exit();
}

if (process.platform !== "darwin") {
  app.disableHardwareAcceleration();
}
app.enableSandbox();
let tray: AppTray;

(async () => {
  if (process.platform === "darwin") {
    async function ensureAccessibilityPermission(): Promise<boolean> {
      if (systemPreferences.isTrustedAccessibilityClient(false)) return true;

      while (!systemPreferences.isTrustedAccessibilityClient(false)) {
        const { response } = await dialog.showMessageBox({
          type: "warning",
          title: "Accessibility permission required",
          message: "Exiled Exchange 2 needs Accessibility permission to run.",
          detail:
            "In System Settings, open Privacy & Security > Accessibility and enable Exiled Exchange 2. You may need to unlock the settings and add the app with the + button. Granting access lets EE2 detect game hotkeys and copy item descriptions.",
          buttons: ["Open Accessibility Settings", "Quit"],
          defaultId: 0,
          cancelId: 1,
        });

        if (response !== 0) return false;

        systemPreferences.isTrustedAccessibilityClient(true);
        try {
          await shell.openExternal(
            "x-apple.systempreferences:com.apple.preference.security?Privacy_Accessibility",
          );
        } catch {
          // The dialog includes the manual path if this deep link is unavailable.
        }

        const granted = await waitUntil(
          () => systemPreferences.isTrustedAccessibilityClient(false),
          60_000,
          1_000,
        );
        if (granted) return true;
      }

      return true;
    }
    const hasPermission = await ensureAccessibilityPermission();
    if (!hasPermission) {
      console.warn("Accessibility permission not granted, exiting");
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
    const gameConfig = new GameConfig(eventPipe, logger);
    const poeWindow = new GameWindow();
    const appUpdater = new AppUpdater(eventPipe);
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const _httpProxy = new HttpProxy(server, logger);
    const fileWriter = new FileWriter(eventPipe, logger);
    const gameLogWatcher = new GameLogWatcher(eventPipe, logger, fileWriter);

    if (process.env.VITE_DEV_SERVER_URL) {
      try {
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

    setTimeout(
      async () => {
        const overlay = new OverlayWindow(eventPipe, logger, poeWindow);
        // eslint-disable-next-line no-new
        new OverlayVisibility(eventPipe, overlay, gameConfig, logger);
        const shortcuts = await Shortcuts.create(
          logger,
          overlay,
          poeWindow,
          gameConfig,
          eventPipe,
        );
        const logGameWindowTarget = (target: GameWindowTarget) => {
          if (target.resolution === "detected") {
            const provider = target.cloudProvider ? " through GeForce NOW" : "";
            if (target.gameVersion === "poe1") {
              logger.write(
                "warn [GameWindow] Detected a Path of Exile 1 window. This fork still uses Path of Exile 2 parsing and pricing data; detection only selects the window.",
              );
            } else {
              const game =
                target.gameVersion === "poe2"
                  ? "Path of Exile 2"
                  : "GeForce NOW window";
              logger.write(
                `info [GameWindow] Auto-detected ${game}${provider}`,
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
                : "info [GameWindow] No supported game window is open yet; EE2 attaches when one opens.",
            );
          } else if (target.resolution === "permission-required") {
            logger.write(
              "info [GameWindow] macOS Screen Recording permission is not granted; automatic window detection was skipped without prompting. Using the Path of Exile 2 default. After granting permission, restart EE2 to detect and attach to the game window.",
            );
          } else if (target.resolution === "unavailable") {
            logger.write(
              "warn [GameWindow] Window detection is unavailable in this session; using the Path of Exile 2 default. Set a window title in General settings to choose another window.",
            );
          }
        };
        poeWindow.on("target-change", logGameWindowTarget);
        eventPipe.onEventAnyClient(
          "CLIENT->MAIN::update-host-config",
          async (cfg) => {
            const target = await overlay.updateOpts(
              cfg.overlayKey,
              cfg.windowTitle,
              cfg.hideOverlayOnBlur,
              cfg.screenOcrEnabled,
            );
            logGameWindowTarget(target);
            shortcuts.updateActions(
              cfg.shortcuts,
              cfg.stashScroll,
              cfg.logKeys,
              cfg.restoreClipboard,
              cfg.language,
              cfg.itemCopyMode,
              cfg.screenOcrEnabled,
              cfg.screenOcrLanguage,
              cfg.chatKey,
            );
            shortcuts.updateDelay(cfg.initialDelay);
            gameLogWatcher.restart(cfg.clientLog ?? "", cfg.readClientLog);
            gameConfig.readConfig(cfg.gameConfig ?? "");
            appUpdater.checkAtStartup();
            tray.overlayKey = cfg.overlayKey;
            fileWriter.restart(cfg.libraryAlpha, cfg.libraryOutputPath);
          },
        );
        uIOhook.start();
        console.log("uIOhook started");
        const port = await startServer(appUpdater, logger);
        // TODO: move up (currently crashes)
        logger.write(`info ${os.type()} ${os.release} / v${app.getVersion()}`);
        overlay.loadAppPage(port);
        tray.serverPort = port;
      },
      // fixes(linux): window is black instead of transparent
      process.platform === "linux" ? 1000 : 0,
    );
  });
})();
