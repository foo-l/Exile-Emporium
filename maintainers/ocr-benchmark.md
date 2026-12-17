# OCR benchmark

How the screen read is measured, what the measurements say, and what was tried and rejected. Measure again before changing a number in `main/src/vision/tooltip.ts` or a rule in `renderer/src/parser/ocr-text.ts`.

## The captures

- The images are screenshots from public reports of the upstream app. They belong to their authors, so they are kept out of the repository, in `ocr-test-data/` (git-ignored) on the owner's Mac.
- The benchmark of 2026-12-15 (#268, #269) counted lines over all 335 images. That number says little: all 335 were looked at on 2026-12-17, and most show the app's own price window, its settings, the trade site or an error dialog, with no game tooltip in them. Of the 63 read as "an item", some were the app's own price window.
- The set used since then is 37 images with a complete, unmarked English tooltip of the game. The app's own window is cut out of them, because the app captures the game window only. The name, the base type and the 181 modifiers of each were typed from the image (`gold.json`).
- Two things a score of this set cannot show: how the read does in the running app, and text under 13 px or over 32 px tall. The images are of many sizes and few are whole game windows.

## The scores

- **Read:** of the 181 modifiers, how many have a line that is at least 85 % the same, and how many of those have the right values. It leaves the parser out. `python3 ocr-test-data/vis.py`
- **Item:** the lines go through `findItemInOcrText`, `createClipboardFromOcr` and `parseClipboard`, and the item is compared with what the same code makes of the typed text: the base type, the modifiers with their values, and modifiers that are not on the item ("wrong"). Only modifiers the parser reads from the typed text count. `ocr-test-data/score.sh`

`ocr-test-data/gold.sh <label>` reads the images with the code of the checkout and writes the lines that both scores use. Run it once before a change and once after it, with two labels.

## Results

| Date | Code | Modifiers read | Right values | `Corrupted` read | Items | Item modifiers | Wrong | Perfect items | Median read |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-17 | after #269 | 137 of 181 | 123 | 1 of 6 | 25 of 37 | 68 of 175 (39 %) | 1 | 11 | 618 ms |
| 2026-12-17 | confidence, centring and text height (`tooltip.ts`) | 179 of 181 | 176 | 5 of 6 | 31 of 37 | 136 of 175 (78 %) | 1 | 26 | 765 ms |

The second row was also compared by eye on ten captures in Russian, Korean and Traditional Chinese, which no number was chosen on: it read more rows of the tooltip and fewer marks in all but one, where the base type in Chinese was lost. It took up to 0.65 s longer on them.

## What was learned

- The recognizer is good. When it gets the right area with its text at the right height, it reads nearly every modifier. The losses were in what the app did before and after.
- **Confidence.** Tesseract gives every word a confidence. Real words have about 96 (median), letters made of the background about 46. The app did not use it.
- **Text height.** The text of the images is 13 to 32 px tall and was always doubled. With its words 36 px tall the read is better, for every contrast tried.
- **Red.** Pure red has a brightness of about 63 of 255. Any contrast that removes the background also removed `Corrupted`, so red counts for at least 0.7 of its value.
- **Noise.** Moving the pixels of the enlarged image by a quarter of a pixel, which cannot matter, changed the item score from 136 to 128 of 175. A change of less than about 10 says nothing on this set.
- **Large windows.** No capture is of a 4K game window. Two captures of 1080 and 1440 px, scaled up to 3840x2160, took 3.3 and 5.4 s with the first read at full size, and 1.6 and 1.3 s with it at half size (1.7 and 1.6 s before #270).

Tried and rejected, all on this set: the brightest channel as the grey value (it lifts the blue background too); page modes 4 and 11 for the second read, and 4, 6, 11 and 12 for the first (worse, or within the noise: see the noise below); a second area of 15 word heights above and below instead of 25 (worse); contrast without the fixed text height (no steady gain).
