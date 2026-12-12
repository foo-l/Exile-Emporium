import { createGlobalState } from "@vueuse/core";
import { readonly, shallowRef } from "vue";
import { Host } from "@/web/background/IPC";
import { ClientLogEvent } from "@ipc/types";
import {
  ClientLogInfoType,
  getClientLogParseVersion,
  parseClientLogText,
} from "./client-log-parser";

const LogRegex =
  /^(?<datetime>\d{4}\/\d{2}\/\d{2} \d{2}:\d{2}:\d{2}) (?<millis>\d+) (?<source>[a-f0-9]+) \[\S+ \S+ \S+\] (?<text>.*)$/;

export const useClientLog = createGlobalState(() => {
  const areaLevel = shallowRef<number>(1);
  const zoneName = shallowRef<string>("G1_1"); // default to riverbank
  const playerLevel = shallowRef<number>(1);
  const areaLevelTyped = shallowRef<boolean>(false);
  const lastCharacter = shallowRef<string>("");
  // true until the log shows the login server: the app may start mid-game
  const inGame = shallowRef<boolean>(true);
  let gameStartMillis = 0;
  let logParseVersion = 0; // UPDATE ME IF GAME LOG FORMAT CHANGES, so the default is correct for current game version

  let currentDateTime = 0;

  function handleLine(line: string) {
    const wholeLineMatch = line.match(LogRegex);
    if (!wholeLineMatch) return;
    const { text, datetime, millis } = wholeLineMatch.groups!;
    const millisNum = Number.parseInt(millis, 10);
    // the game start, the character selection and a disconnect all go through the login server
    if (/^(Async connecting|Connected) to \S*login\./.test(text)) {
      inGame.value = false;
    }

    const data = parseClientLogText(text, datetime, millisNum, logParseVersion);
    updateRefsFromData(data);
    if (data.ts < currentDateTime) {
      console.warn(`time just went backwards: ${data.ts} < ${currentDateTime}`);
    }
    currentDateTime = data.ts;

    if (data.type !== ClientLogInfoType.Log) {
      // skip everything we dont care about
      Host.sendEvent({
        name: "CLIENT->MAIN::write-data",
        payload: {
          action: "client-log-event",
          data,
          close: false,
        },
      });
    }
  }

  function updateRefsFromData(data: ClientLogEvent) {
    if (data.type === ClientLogInfoType.GameStart) {
      gameStartMillis = data.ms;
    } else if (data.type === ClientLogInfoType.LoadZone) {
      inGame.value = true;
      // ignore town/hideout for purpose of level tracking
      if (!(data.zone.includes("town") || data.zone.includes("hideout"))) {
        if (data.zone === "g1_1") {
          // can only be on riverbank if new character
          playerLevel.value = 1;
        }

        areaLevel.value = data.areaLevel;
        zoneName.value = data.zone;
      }
    } else if (data.type === ClientLogInfoType.LevelUp) {
      playerLevel.value = data.level;
      lastCharacter.value = data.charName;
    } else if (data.type === ClientLogInfoType.GameVersion) {
      logParseVersion = getClientLogParseVersion(data.version);
    }

    if (data.ms < gameStartMillis) {
      console.warn("Millis rolled over");
    }
  }

  function setPlayerLevel(level: number | "") {
    if (level === "") {
      return;
    }
    playerLevel.value = level;
  }

  function setAreaLevel(level: number | "") {
    if (level === "") {
      return;
    }
    areaLevel.value = level;
    areaLevelTyped.value = true;
  }

  function testOnlyResetGameMillis() {
    gameStartMillis = 0;
  }

  return {
    handleLine,
    playerLevel: readonly(playerLevel),
    areaLevel: readonly(areaLevel),
    zoneName: readonly(zoneName),
    areaLevelTyped: readonly(areaLevelTyped),
    inGame: readonly(inGame),
    setPlayerLevel,
    setAreaLevel,
    testOnlyResetGameMillis,
  };
});
