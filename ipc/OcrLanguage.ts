export interface OcrLanguageManifest {
  languages: Record<string, { model: string }>;
}

export function resolveOcrModelSet(
  language: string,
  manifest: OcrLanguageManifest,
): string[] {
  const model = manifest.languages[language]?.model;
  if (!model) throw new Error(`Unsupported OCR language: ${language}`);
  return model === "eng" ? ["eng"] : [model, "eng"];
}
