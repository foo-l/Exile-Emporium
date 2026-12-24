import { init } from "@/assets/data";
import {
  createClipboardFromOcr,
  findItemInOcrText,
  ItemRarity,
  parseClipboard,
} from "@/parser";
import { readItemLines } from "@/parser/ocr-text";
import { setupTests } from "@specs/vitest.setup";
import { describe, expect, it } from "vitest";

// Lines as Tesseract reads them: in scripts without spaces between words it
// puts some between the characters, and it drops accents of small capitals.
const READS = [
  {
    lang: "ja",
    base: "Runic Fork",
    rarity: ItemRarity.Rare,
    lines: [
      "通 ビー トル バイ ト",
      "ルー ニッ ク フ ォ ー ク",
      "ワン ド : アイ テム レベ ル : 77",
      "物理 ダメ ー ジ : 116-264",
      "雷 ダ メー ジ が 45% 増 加 す る",
      "最大 マナ が 796 減 少 する",
    ],
    stats: ["#% increased Lightning Damage=45", "#% increased maximum Mana=-7"],
  },
  {
    lang: "ko",
    base: "Ancient Buckler",
    rarity: ItemRarity.Normal,
    lines: [
      "고 대 의 버 클러",
      "버 클 러 : 아이템 레벨: 64",
      "방 어 도: 26",
      "방 어 도 123% 감소",
      "생명력 최대치 +17",
      "힘 +149",
    ],
    stats: [
      "# to maximum Life=17",
      "#% increased Armour=-123",
      "# to Strength=149",
    ],
  },
  {
    lang: "cmn-Hant",
    base: undefined,
    rarity: ItemRarity.Unique,
    lines: [
      "伊 瑞 的 栽培",
      "符 煉 疾 行 者 背心",
      "護 甲 值 : 793",
      "+26 點 力量",
      "+87 最 大 能 量 護 盾",
      "+3196 閃 電抗 性",
    ],
    stats: [
      "# to Strength=26",
      "# to maximum Energy Shield=87",
      "#% to Lightning Resistance=31",
    ],
  },
  {
    lang: "th",
    base: "Grounding Charm",
    rarity: ItemRarity.Normal,
    lines: [
      "Grounding Charm",
      "เค ร ื ่ อ ง ร า ง : เล เว ล ไอ เท ม : 9",
      "เพ ิ ่ ม จ ํ า น ว น ชา ร ์ จ ท ี ่ ใช ้ ง า น 110%",
    ],
    stats: ["#% increased Charges per use=110"],
  },
  {
    lang: "de",
    base: "Expedition Tablet",
    rarity: ItemRarity.Normal,
    lines: [
      "EXPEDITION-TAFEL",
      "INSTABILE RISSE BENOTIGEN NACH DEM FULLEN DES TIMERS 40 ZUSATZLICHE SEKUNDEN, BIS SIE",
      "ZUSAMMENBRECHEN",
    ],
    stats: [
      "Unstable Breaches in Map take an additional second to collapse after timer is filled=40",
    ],
  },
] as const;

describe("a read in another language", () => {
  it.each(READS)("$lang: finds the item and its modifiers", async (read) => {
    setupTests({ language: read.lang });
    await init(read.lang);

    const draft = findItemInOcrText(read.lines.join("\n"))!;
    const item = parseClipboard(
      createClipboardFromOcr(draft.text, draft.rarity)!,
    )._unsafeUnwrap();

    expect(draft.rarity).toBe(read.rarity);
    if (read.base) expect(item.info.refName).toBe(read.base);
    expect(
      item.newMods
        .flatMap((mod) => mod.stats)
        .map((stat) => `${stat.stat.ref}=${stat.roll?.value}`)
        .sort(),
    ).toEqual([...read.stats].sort());
  });

  it("restores a French property name that was read without its accents", async () => {
    setupTests({ language: "fr" });
    await init("fr");

    const text = createClipboardFromOcr(
      "CHARME EN AMÉTHYSTE\nPREREQUIS : NIVEAU 60\n80% D'AUGMENTATION DE LA DUREE DE L'EFFET DES CHARMES",
      ItemRarity.Magic,
    )!;

    expect(parseClipboard(text)._unsafeUnwrap().requires?.level).toBe(60);
  });

  // "Armour" is a property and, without a colon, the text of a modifier
  it.each([
    ["ko", "방어도", "방 어 도 +26"],
    ["ja", "アーマー", "アー マー +26"],
    ["th", "ค่าเกราะ", "ค่าเกราะ +26"],
  ])(
    "%s: keeps a modifier that is spelled like a property",
    async (lang, name, line) => {
      setupTests({ language: lang as "ko" });
      await init(lang);

      const { body } = readItemLines(`${name}: 110\n${line}`, ItemRarity.Rare);

      expect(body.at(-1)).toMatchObject({
        section: "modifiers",
        recognized: true,
      });
    },
  );

  it("finds the base type inside the name of a magic item without spaces", async () => {
    setupTests({ language: "ja" });
    await init("ja");

    const draft = findItemInOcrText(
      "燃え る ルー ニッ ク フォ ーク の\n雷 ダ メー ジ が 45% 増 加 す る",
    );

    expect(draft).toMatchObject({ rarity: ItemRarity.Magic });
    expect(draft!.text.split("\n")[0]).toBe("ルーニックフォーク");
  });
});
