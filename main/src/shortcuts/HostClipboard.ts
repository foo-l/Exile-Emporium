import type { Clipboard } from "electron";
import type { Logger } from "../RemoteLogger";
import type { ItemTextSource } from "../platform/GameServices";

const POLL_DELAY = 48;
const POLL_LIMIT = 500;

// PoE must read clipboard within this timeframe,
// after that we restore clipboard.
// If game lagged for some reason, it will read
// wrong content (= restored clipboard, potentially containing password).
const RESTORE_AFTER = 120;
type ClipboardTextPort = Pick<Clipboard, "readText" | "writeText">;

export class HostClipboard implements ItemTextSource {
  private pollPromise?: Promise<string>;
  private elapsed = 0;
  private shouldRestore = false;
  private logPollResults = false;
  private initialDelay = POLL_DELAY;

  private isRestored = true;

  get isPolling() {
    return this.pollPromise != null;
  }

  constructor(
    private logger: Logger,
    private clipboard: ClipboardTextPort,
  ) {}

  updateOptions(restoreClipboard: boolean, logPollResults: boolean) {
    this.shouldRestore = restoreClipboard;
    this.logPollResults = logPollResults;
  }

  async readItemText(): Promise<string> {
    this.elapsed = 0;
    if (this.pollPromise) {
      return await this.pollPromise;
    }

    const pollPromise = this.readItemTextOnce();
    this.pollPromise = pollPromise;
    try {
      return await pollPromise;
    } finally {
      if (this.pollPromise === pollPromise) {
        this.pollPromise = undefined;
      }
    }
  }

  private async readItemTextOnce(): Promise<string> {
    let textBefore = await this.clipboard.readText();
    if (isPoeItem(textBefore)) {
      textBefore = "";
      if (process.platform !== "linux") {
        await this.clipboard.writeText("");
      } else {
        // workaround KDE's "Prevent empty clipboard" feature
        // see https://github.com/SnosMe/awakened-poe-trade/issues/1790#issuecomment-4062830614 (please don't comment on, add issue in EE2 if discussion is requested)
        await this.clipboard.writeText(`__EE2_FORCE_EMPTY_${Date.now()}`);
      }
    } else if (process.platform === "linux") {
      // workaround bug in Proton 10+ https://github.com/SnosMe/awakened-poe-trade/issues/1846 (please don't comment on, add issue in EE2 if discussion is requested)
      await this.clipboard.writeText(`__EE2_FORCE_EMPTY_${Date.now()}`);
    }

    return await new Promise<string>((resolve, reject) => {
      const poll = async () => {
        try {
          const textAfter = await this.clipboard.readText();

          if (isPoeItem(textAfter)) {
            if (this.logPollResults) {
              this.logger.write(
                `debug [ClipboardPoller] Received item text after ${this.elapsed}ms (${textAfter.length} characters).`,
              );
            }
            if (this.shouldRestore) {
              await this.clipboard.writeText(textBefore);
            }
            resolve(textAfter);
          } else {
            this.elapsed += POLL_DELAY;
            if (this.elapsed < POLL_LIMIT) {
              setTimeout(poll, POLL_DELAY);
            } else {
              if (this.shouldRestore) {
                await this.clipboard.writeText(textBefore);
              }
              this.logger.write(
                `warn [ClipboardPoller] No item text found after ${this.elapsed}ms (clipboard length: ${textAfter.length}).`,
              );
              reject(new Error("Reading clipboard timed out"));
            }
          }
        } catch (error) {
          reject(error);
        }
      };
      setTimeout(poll, this.initialDelay);
    });
  }

  // when `shouldRestore` is false, this function continues
  // to work as a throttler for callback
  restoreShortly(cb: (clipboard: ClipboardTextPort) => void | Promise<void>) {
    // Not only do we not overwrite the clipboard, but we don't exec callback.
    // This throttling helps against disconnects from "Too many actions".
    if (!this.isRestored) {
      return;
    }

    this.isRestored = false;
    void (async () => {
      let saved: string;
      try {
        saved = await this.clipboard.readText();
      } catch {
        this.isRestored = true;
        this.logger.write(
          "warn [ClipboardPoller] Could not read the clipboard before game input.",
        );
        return;
      }

      try {
        await cb(this.clipboard);
      } catch {
        this.logger.write(
          "warn [ClipboardPoller] Could not prepare clipboard text for game input.",
        );
      }

      setTimeout(() => {
        void (async () => {
          try {
            if (this.shouldRestore) {
              await this.clipboard.writeText(saved);
            }
          } catch {
            this.logger.write(
              "warn [ClipboardPoller] Could not restore the clipboard after game input.",
            );
          } finally {
            this.isRestored = true;
          }
        })();
      }, RESTORE_AFTER);
    })();
  }

  updateDelay(delay: number) {
    this.initialDelay = delay;
  }
}

function isPoeItem(text: string) {
  return LANGUAGE_DETECTOR.find(
    ({ firstLine, uncutSkillGemLine }) =>
      text.startsWith(firstLine) || text.startsWith(uncutSkillGemLine),
  );
}

const LANGUAGE_DETECTOR = [
  {
    lang: "en",
    firstLine: "Item Class: ",
    uncutSkillGemLine: "Rarity: ",
  },
  {
    lang: "ru",
    firstLine: "Класс предмета: ",
    uncutSkillGemLine: "Редкость: ",
  },
  {
    lang: "fr",
    firstLine: "Classe d'objet: ",
    uncutSkillGemLine: "Rareté: ",
  },
  {
    lang: "de",
    firstLine: "Gegenstandsklasse: ",
    uncutSkillGemLine: "Seltenheit: ",
  },
  {
    lang: "pt",
    firstLine: "Classe do Item: ",
    uncutSkillGemLine: "Raridade: ",
  },
  {
    lang: "es",
    firstLine: "Clase de objeto: ",
    uncutSkillGemLine: "Rareza: ",
  },
  {
    lang: "th",
    firstLine: "ชนิดไอเทม: ",
    uncutSkillGemLine: "Rarity: ",
  },
  {
    lang: "ko",
    firstLine: "아이템 종류: ",
    uncutSkillGemLine: "아이템 희귀도: ",
  },
  {
    lang: "cmn-Hant",
    firstLine: "物品種類: ",
    uncutSkillGemLine: "稀有度: ",
  },
  {
    lang: "cmn-Hans",
    firstLine: "物品类别: ",
    uncutSkillGemLine: "Rarity: ",
  },
  {
    lang: "ja",
    firstLine: "アイテムクラス: ",
    uncutSkillGemLine: "レアリティ: ",
  },
];
