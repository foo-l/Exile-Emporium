import { describe, expect, it } from "vitest";
import rawLanguageConfig from "../../main/ocr-languages.json";
import { resolveOcrModelSet } from "../../ipc/OcrLanguage";

const languageConfig = rawLanguageConfig as {
  languages: Record<string, { model: string; label: string }>;
  sha256: Record<string, string>;
};

describe("OCR language manifest", () => {
  it("maps every app language to a pinned Tesseract model", () => {
    expect(Object.keys(languageConfig.languages)).toEqual([
      "en",
      "ru",
      "cmn-Hant",
      "ko",
      "ja",
      "de",
      "es",
      "pt",
      "fr",
      "it",
    ]);
    for (const { model } of Object.values(languageConfig.languages)) {
      expect(languageConfig.sha256[model]).toMatch(/^[a-f0-9]{64}$/);
    }
  });

  it("includes Italian OCR data", () => {
    expect(languageConfig.languages.it).toEqual({
      model: "ita",
      label: "Italian",
    });
  });

  it("loads only the selected model and English, except for English alone", () => {
    for (const [language, { model }] of Object.entries(
      languageConfig.languages,
    )) {
      expect(resolveOcrModelSet(language, languageConfig)).toEqual(
        model === "eng" ? ["eng"] : [model, "eng"],
      );
    }
  });

  it("rejects an OCR locale without a bundled model", () => {
    expect(() => resolveOcrModelSet("xx", languageConfig)).toThrow(
      "Unsupported OCR language: xx",
    );
  });
});
