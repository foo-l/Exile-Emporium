import type { Clipboard } from "electron";
import type { Logger } from "../RemoteLogger";
import type { ItemTextSource } from "../platform/GameServices";
import {
  CLIPBOARD_READ_DELAY,
  clampClipboardReadDelay,
} from "../../../ipc/ClipboardReadDelay";

// Game input through the clipboard runs at most once in this many milliseconds.
// This throttling helps against disconnects from "Too many actions".
const INPUT_THROTTLE = 120;
type ClipboardTextPort = Pick<Clipboard, "readText" | "writeText">;

export class HostClipboard implements ItemTextSource {
  private readPromise?: Promise<string>;
  private logReadResults = false;
  private readDelay = CLIPBOARD_READ_DELAY.default;
  private inputReady = true;

  constructor(
    private logger: Logger,
    private clipboard: ClipboardTextPort,
  ) {}

  updateOptions(logReadResults: boolean) {
    this.logReadResults = logReadResults;
  }

  updateDelay(delay: number) {
    this.readDelay = clampClipboardReadDelay(delay);
  }

  async readItemText(pressCopyKeys: () => void): Promise<string> {
    // A press during a read shares it: no second copy and no second read.
    if (this.readPromise) {
      return await this.readPromise;
    }

    const readPromise = this.readItemTextOnce(pressCopyKeys);
    this.readPromise = readPromise;
    try {
      return await readPromise;
    } finally {
      if (this.readPromise === readPromise) {
        this.readPromise = undefined;
      }
    }
  }

  // GGG's developer policy allows one clipboard read per key press. Writing is not
  // reading: emptying the clipboard first means the one read never sees an earlier item.
  private async readItemTextOnce(pressCopyKeys: () => void): Promise<string> {
    if (process.platform !== "linux") {
      await this.clipboard.writeText("");
    } else {
      // workaround KDE's "Prevent empty clipboard" feature
      // see https://github.com/SnosMe/awakened-poe-trade/issues/1790#issuecomment-4062830614 (please don't comment on, add issue in EE2 if discussion is requested)
      // and a bug in Proton 10+ https://github.com/SnosMe/awakened-poe-trade/issues/1846 (please don't comment on, add issue in EE2 if discussion is requested)
      await this.clipboard.writeText(`__EE2_FORCE_EMPTY_${Date.now()}`);
    }
    // Electron's write lands when its promise resolves; a copy before that would be erased.
    pressCopyKeys();

    await new Promise((resolve) => setTimeout(resolve, this.readDelay));
    const text = await this.clipboard.readText();
    if (!isPoeItem(text)) {
      this.logger.write(
        `warn [ClipboardPoller] No item text found ${this.readDelay} ms after the copy keys (clipboard length: ${text.length}).`,
      );
      throw new Error("No item text in the clipboard");
    }
    if (this.logReadResults) {
      this.logger.write(
        `debug [ClipboardPoller] Received item text (${text.length} characters).`,
      );
    }
    return text;
  }

  // Chat and stash search paste through the clipboard. They do not read it:
  // saving the user's text to restore it later would be a read.
  throttleClipboardInput(
    cb: (clipboard: ClipboardTextPort) => void | Promise<void>,
  ) {
    // Not only do we not overwrite the clipboard, but we don't exec callback.
    if (!this.inputReady) {
      return;
    }

    this.inputReady = false;
    void (async () => {
      try {
        await cb(this.clipboard);
      } catch {
        this.logger.write(
          "warn [ClipboardPoller] Could not prepare clipboard text for game input.",
        );
      }

      setTimeout(() => {
        this.inputReady = true;
      }, INPUT_THROTTLE);
    })();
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
