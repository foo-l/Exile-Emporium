# OCR benchmark

How the screen read is measured, what the measurements say, and what was tried and rejected. Measure again before changing a number in `main/src/vision/tooltip.ts` or a rule in `renderer/src/parser/ocr-text.ts`.

## The captures

- The images are screenshots from public reports of the upstream app. They belong to their authors, so they are kept out of the repository, in `ocr-test-data/` (git-ignored) on the owner's Mac.
- The benchmark of 2026-12-15 (#268, #269) counted lines over all 335 images. That number says little: all 335 were looked at on 2026-12-17, and most show the app's own price window, its settings, the trade site or an error dialog, with no game tooltip in them. Of the 63 read as "an item", some were the app's own price window.
- The set used since then is 37 images with a complete, unmarked English tooltip of the game. The app's own window is cut out of them, because the app captures the game window only. The name, the base type and the 181 modifiers of each were typed from the image (`gold.json`).
- Two things a score of this set cannot show: how the read does in the running app, and text under 13 px or over 32 px tall. The images are of many sizes and few are whole game windows.
- Since #281 there are two more sets, each in two halves. The `dev` half was used to find what is lost; the `test` half was only scored, so its numbers say more about the next item.
  - `real2/`: 36 more screenshots from public reports (18 and 18) in English, Japanese, Traditional Chinese, Russian and French, with typed answers.
  - `synth/`: 400 drawn game windows (200 and 200, 20 per language in each half) in the ten app languages, 720p to 4K, with backgrounds, chat and lists around the tooltip. Their answers come from the game data. The font is not the game's, so they show what breaks by size, place and language, not how well the game's own text is read.
- Since 2026-12-24 there is the owner's set, `owner`: the 100 newest screenshots of the owner's own OCR log, whole windows of the English game streamed through GeForce NOW, 80 at 1920x1080 and 20 at 1368x770. They are in `owner-log-2026-12-24/` with the lines typed from each image (`truth.ndjson`); `tools/set.py` there writes `synth/owner.json` from them. They are the owner's play and stay out of the repository like the rest. Several items are in it two or three times, and the rarity of an item is the one the app gives the typed lines.
- Since 2026-12-31 there is `owner-1231`: the 23 reads of the owner's log of 2026-12-27 to 2026-12-29 that had a fault and a screenshot, typed by hand (`owner-log-2026-12-31/truth/`; `tools/set.py` there writes `synth/owner-1231.json`). It holds failing reads only, so its score says what is left of them, not how often a read is right: 97 of the 123 reads of that log were fully right.

## The scores

- **Read:** of the 181 modifiers, how many have a line that is at least 85 % the same, and how many of those have the right values. It leaves the parser out. `python3 ocr-test-data/vis.py`
- **Item:** the lines go through `findItemInOcrText`, `createClipboardFromOcr` and `parseClipboard`, and the item is compared with what the same code makes of the typed text: the base type, the modifiers with their values, and modifiers that are not on the item ("wrong"). Only modifiers the parser reads from the typed text count. `ocr-test-data/score.sh`

Both scores of any set, and the CPU time of each read, come from one script, run from the root of the checkout to measure:

```sh
sh ocr-test-data/synth/tools/score.sh <label> gold        # or real2-dev, real2-test, dev, test, owner, owner-1231
```

It writes `ocr-test-data/synth/results/<label>-<set>.txt`, with tables by language, size and background, and every loss in the `.json` beside it. In `synth/tools/`, `readset.sh` and `reparse.sh` do its two halves alone (a change in the parser needs only the second), `reparse-stored.sh` scores the lines of a stored result with the parser of the checkout, `props.py` and `weapon.sh` count the property lines of the owner's sets, which the item score leaves out, `cmp.py` compares two stored results and names the images that got worse, `loss.py` prints the lines of the items that lost something, `locator/run.sh` scores the search for the tooltip without Tesseract, and `gen.mjs --set <name> --seed <n>` draws new images. `synth/BASELINE.md` has the details. CPU time is used because the Mac is often busy.

The older scripts still work for the 37 images: `ocr-test-data/gold.sh <label>` reads the images with the code of the checkout and writes the lines that both scores use. Run it once before a change and once after it, with two labels.

## Results

| Date | Code | Modifiers read | Right values | `Corrupted` read | Items | Item modifiers | Wrong | Perfect items | Median read |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| 2026-12-17 | after #269 | 137 of 181 | 123 | 1 of 6 | 25 of 37 | 68 of 175 (39 %) | 1 | 11 | 618 ms |
| 2026-12-17 | confidence, centring and text height (`tooltip.ts`) | 179 of 181 | 176 | 5 of 6 | 31 of 37 | 136 of 175 (78 %) | 1 | 26 | 765 ms |
| 2026-12-17 | item names and modifiers (`ocr-text.ts`, #271) | same read | | | 37 of 37 | 171 of 175 (98 %) | 0 | 36 | 765 ms |

### Numbers read wrong (#330)

2026-12-31. Before is `master` at `d5ac1825`, with the game data of #322, so its numbers differ a little from those after #324. After adds `withSureNumbers` (`tooltip.ts`).

| Set | Items | | Item modifiers | | Wrong | | Perfect items | | Median CPU time | |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| | before | after | before | after | before | after | before | after | before | after |
| `owner`, 100 streamed | 92 | 92 of 100 | 384 | 388 of 415 | 4 | 0 | 88 | 92 | 640 ms | 676 ms |
| `owner-1231`, 23 failing reads | 21 | 21 of 22 | 83 | 89 of 96 | 6 | 0 | 15 | 21 | 689 ms | 745 ms |
| `gold`, 37 real | 37 | 37 of 37 | 175 | 175 of 175 | 1 | 1 | 36 | 36 | 497 ms | 529 ms |
| `real2-dev`, 18 real | 9 | 9 of 12 | 28 | 28 of 42 | 2 | 2 | 7 | 7 | 476 ms | 465 ms |
| `real2-test`, 18 real | 9 | 9 of 9 | 40 | 40 of 41 | 1 | 1 | 7 | 7 | 447 ms | 506 ms |
| `synth` dev, 200 drawn | 163 | 163 of 188 | 396 | 401 of 486 | 7 | 3 | 131 | 136 | 568 ms | 634 ms |
| `synth` test, 200 drawn | 155 | 155 of 189 | 375 | 383 of 472 | 8 | 4 | 133 | 136 | 606 ms | 664 ms |

No image of any set got worse. The times are of a loaded Mac; the second reads alone take 9 ms of CPU for an item of the owner's sets (median, 35 ms at most), about 4 ms each, 2 or 3 for an item. On the drawn windows of `dev` they take 19 ms (median) and in one window 335 ms.

- **Cause.** The picture is clear. Tesseract reads a whole line at once, and beside other words it takes a part of a wide or thin character for one more digit: the first ring of the `%` ("94%" as 949%), a stroke of a "1" or "5" ("+1" as +17, "151" as 1591), or it takes a "5" for a "9" or a `§`. The same row read again at 28 to 50 px gives now one answer, now the other. The word alone is read right in 70 of 72 tries: the eight reads at three heights and three contrasts.
- Tesseract is less sure of such a word: all wrong numbers of the owner's sets were under 94 of 100, most right ones over it.
- A second read counts only when it is surer, is a value, and lost neither the `%` nor its start. The `%` rule stops "12%" from becoming 129. The rule for the start was added after the `synth` test set, held out until then, showed "54%" as 4% in a Chinese window, where the box of the word cut its first digit; so `test` is no longer fully unseen for it.
- Values that can be mistaken for the fault, in the words of the development sets with a typed answer: 69 with three digits and a `%`, 65 right before and 67 after; the 7 of them that end in 9 (as in "109%"), the 24 without `%` that end in 7 or 9 and the 2 real "+17" all stay right. Decimals 85 to 89 of 92, negative values 16 to 17 of 17, "10-57" 40 to 43 of 44, rolls with their range 107 to 111 of 115. The two UHD captures do not change.

Tried, on the number words of `owner`, `owner-1231`, `gold` and `real2-dev` (32 wrong, 1,095 right) and of `synth` dev (31 wrong), or with the whole score where sets are named:

| Candidate | Result | Verdict |
| --- | --- | --- |
| The unsure number read again alone, 30 px tall, contrast 30/200, when surer | real sets 25 of 32 wrong numbers fixed, drawn 11 of 31, no right one broken | kept |
| The same with the contrast and height of the area (50/160, 36 px) | 23 and 5 | dropped, fixes less |
| The same at 0/255, 30 to 44 px (counted without the `%` rule) | 21 real, 2 to 6 right ones broken | dropped |
| The same as a single word or a raw line (modes 8 and 13) | 3 of 27 in the owner's two sets | dropped |
| The same with only digits and signs allowed, or with a black border | the same numbers as without | dropped, no gain |
| Only below a confidence of 90 instead of 94 | 23 real instead of 25, 1.0 instead of 2.4 reads an item | dropped, "115%" as 15% and "26-49" as 20-49 stay wrong |
| Two other reads that agree, whatever the confidence | 22 to 24 fixed, 2 to 5 right ones broken, every number read twice more | dropped |
| A digit whose own box is narrow | under 0.2 of the height: 2 fixed; under 0.3: 5 fixed, 11 broken | dropped |
| The width of the word for its characters | "949%" 0.91, "189%" 1.05, "149" 1.53; right numbers 0.89 to 1.58 | dropped, no line between them |
| The whole area at contrast 30/200, without a second read | `owner` 391, `owner-1231` 96 of 96, `gold` 163, `synth` dev items 158 | dropped, `gold` loses 12 |
| The whole area at 30/200, 40/180 or 50/200, with the second read | `owner` 392, 391, 384; `gold` 165, 174, 175; `owner-1231` 96, 89, 96 | dropped, each loses in one set |
| The whole area with words 30 or 42 px tall | 671 and 664 of 727 typed lines of the owner with the right numbers, 672 at 36 px | dropped |
| The range a value can have (`tiers.json`) | knows the range of 1 of the 8 reads: no uniques, jewels, tablets, implicits or properties | dropped |

Left: in Chinese, Japanese and Korean the box of a number often reaches over the words after it, so its second read is not a value and does not count.

### The tooltip not found, or without its head (#331)

2026-12-31. Before is `master` at `d5ac1825`, after adds the two brightness levels and the header of a gem (`text-lines.ts`, `tooltip.ts`) and the names of gems (`findGems`, `ocr-text.ts`). A gem counts as an item since then, so the lines read before are scored with the new parser too: both sides count the same items. The new parser alone changes `synth` only (4 items more in dev, 7 in test).

| Set | Items | | Item modifiers | | Wrong | | Perfect items | | Tesseract reads | | Median CPU time | |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| | before | after | before | after | before | after | before | after | before | after | before | after |
| `owner`, 100 streamed | 92 | 98 of 100 | 384 | 401 of 415 | 4 | 2 | 88 | 96 | 351 | 174 | 653 ms | 556 ms |
| `owner-1231`, 23 failing reads | 21 | 23 of 23 | 83 | 95 of 96 | 6 | 1 | 15 | 22 | 90 | 32 | 829 ms | 656 ms |
| `gold`, 37 real | 37 | 37 of 37 | 175 | 175 of 175 | 1 | 1 | 36 | 36 | 54 | 54 | 477 ms | 482 ms |
| `real2-dev`, 18 real | 9 | 10 of 12 | 28 | 29 of 42 | 2 | 4 | 7 | 7 | 39 | 36 | 468 ms | 470 ms |
| `real2-test`, 18 real | 9 | 9 of 9 | 40 | 36 of 41 | 1 | 0 | 7 | 7 | 32 | 41 | 444 ms | 497 ms |
| `synth` dev, 200 drawn | 167 | 169 of 197 | 396 | 412 of 486 | 7 | 7 | 135 | 140 | 412 | 391 | 558 ms | 596 ms |
| `synth` test, 200 drawn | 162 | 166 of 199 | 375 | 383 of 472 | 8 | 13 | 140 | 144 | 417 | 428 | 606 ms | 640 ms |

Measured again by the lead after the merge with #330 (numbers read a second time), on the merged code; "before" is `master` at `95c49b91`:

| Set | Items | | Item modifiers | | Wrong | | Perfect items | |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| | before | after | before | after | before | after | before | after |
| `owner`, 100 streamed | 92 | 98 of 100 | 388 | 403 of 415 | 0 | 0 | 92 | 98 |
| `owner-1231`, 23 failing reads | 21 of 22 | 23 of 23 | 89 | 96 of 96 | 0 | 0 | 21 | 23 |
| `gold`, 37 real | 37 | 37 of 37 | 175 | 175 of 175 | 1 | 1 | 36 | 36 |
| `real2-dev`, 18 real | 9 | 10 of 12 | 28 | 30 of 42 | 2 | 3 | 7 | 8 |
| `real2-test`, 18 real | 9 | 9 of 9 | 40 | 36 of 41 | 1 | 0 | 7 | 7 |
| `synth` dev, 200 drawn | 163 of 188 | 169 of 197 | 401 | 415 of 486 | 3 | 5 | 136 | 143 |
| `synth` test, 200 drawn | 155 of 189 | 166 of 199 | 383 | 389 of 472 | 4 | 8 | 136 | 146 |

The second read of unsure numbers takes back most of the "%" read as "9" that this change showed alone in the owner's sets (2 and 1 wrong values there, 0 with both). Accepted losses: the four modifiers of `ee_681_2` in `real2-test`, a screenshot cut off at the screen edge, and 2 and 4 more wrong values in the drawn sets.

The Mac was busy with other work during both runs, so a difference of some 40 ms says nothing.

- **Cause.** A stroke counted from a brightness of 105. The orange, red and blue text of a tooltip has 95 to 150 in the grey picture, the names on the ground more. In 34 of the 200 screenshots of the owner's two logs the tooltip was not located, in 27 of them it was not even a candidate, and a ground label, chat or the whole window was read. In "Candlemaker" the title was seen and the rows below it were not: the gap kept the title out of the tooltip.
- **Gems.** Name, tags and level stand on the left beside the icon, so they are on no centre line. They are now read as an area of their own, one more read, only when at least three such rows are found: in 1 of 452 images, the gem.
- **Worse.** `real2-test` loses the four modifiers of `ee_681_2`, the screenshot cut off at its left edge (see #281 below): its rows have no common centre, and the numbers at their left are left out. `real2-dev`: "+34%" as 340 in an item that was not found before, and "62" as 2. `owner`: "12%" as 129 and "18" with its percent sign as 189, both at 1368x770. `synth`: 9 images of dev and 13 of test lose a modifier and 17 and 14 gain; most of the lost are a `%` read as `9` or a title in small Chinese, Japanese, Korean or Thai text. The area is another by a few pixels, and such text reads differently for less (see the noise below).

Located, of the 200 screenshots of the owner, 52 other real ones and the 200 of `synth` dev (place typed or checked by hand):

| Least brightness | 105 | 90 | 85 | 80 | 70 | 95 and 70 | 90 and 70 | 85 and 70 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| `owner` logs | 166 | 199 | 198 | 198 | 199 | 199 | 199 | 198 |
| other real | 52 | 52 | 52 | 51 | 51 | 52 | 52 | 52 |
| `synth` dev | 186 | 196 | 196 | 195 | 199 | 199 | 199 | 199 |

85 and 70 is used because it is the only pair with which `gold` keeps 175 of 175 (174 with 90 and 70, 173 with 95 and 70).

Tried and rejected:

- A darker ground for the box (20 to 35 instead of the present level, power 3 and 6): 164 to 166 of the owner's 200 with the old brightness; with the new one `synth` dev falls from 199 to 194 to 196.
- More weight for a wide band at the top of the box: nothing gained on real screenshots.
- Less weight for rows with uneven gaps: `synth` dev 192 to 195.
- Reading the two best places: in 27 of the 34 lost windows the tooltip was not among them. With the new brightness only 1 of 252 real screenshots has a second place within a factor of 1.5, and it is the same tooltip.
- For a row found and not read, another scale, a lower confidence or cutting the ornaments: of the 97 such rows left in 255 real screenshots none is a name or a modifier. "Candlemaker" alone reads with a confidence of 55 at one text height and 92 at others.
- For the gem, reading the header over the whole width of the box: the art beside it adds marks.

A harder test: nine ground labels pasted into 173 of the owner's windows. The tooltip was found in 125 before and in 166 after. The seven left are tooltips of four or five rows among eight labels on a dark floor. Open.

### Coloured values lost in the grey picture (#332)

2026-12-31. Before is `master` at `d5ac1825`, after adds `withLostWords` (`tooltip.ts`) and `liftBlue` (`image.ts`). Both sides were read on the same day with the same game data, so the numbers before differ a little from those of #324.

| Set | Items | | Item modifiers | | Wrong | | Perfect items | | Tesseract calls | | Median CPU time | |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| | before | after | before | after | before | after | before | after | before | after | before | after |
| `owner`, 100 streamed | 92 | 92 of 100 | 384 | 384 of 415 | 4 | 4 | 88 | 88 | 351 | 365 | 665 ms | 643 ms |
| `owner-1231`, 23 failing reads | 21 | 21 of 22 | 83 | 83 of 96 | 6 | 6 | 15 | 15 | 90 | 95 | 703 ms | 711 ms |
| `gold`, 37 real | 37 | 37 of 37 | 175 | 175 of 175 | 1 | 1 | 36 | 36 | 54 | 64 | 485 ms | 470 ms |
| `real2-dev`, 18 real | 9 | 9 of 12 | 28 | 28 of 42 | 2 | 2 | 7 | 7 | 39 | 45 | 462 ms | 468 ms |
| `real2-test`, 18 real | 9 | 9 of 9 | 40 | 40 of 41 | 1 | 1 | 7 | 7 | 32 | 40 | 452 ms | 475 ms |
| `synth` dev, 200 drawn | 163 | 163 of 188 | 396 | 396 of 486 | 7 | 7 | 131 | 131 | 412 | 517 | 574 ms | 642 ms |
| `synth` test, 200 drawn | 155 | 155 of 189 | 375 | 376 of 472 | 8 | 8 | 133 | 133 | 417 | 518 | 610 ms | 670 ms |

Measured again by the lead on the code merged with #330 and #331; "before" is `master` at `1ecf0cef`. The modifier scores do not show this change, the weapon and defence values of `owner` and `owner-1231` do (`weapon.sh`):

| Reach of the look beside a row, in word heights | Weapon and defence values right / lost / wrong | `gold` modifiers |
| --- | --- | --- |
| before | 101 / 7 / 2 | 175 of 175 |
| 2.5 (`SEGMENT_GAP`, as the change was written) | 107 / 2 / 1 | 174: "PREFIX ADDS 2(2-3) TO 5(4-6) PHYSICAL DAMAGE TO ATTACKS T8", the labels of a long modifier read into its row |
| 1 | 102 / 6 / 2 | 175 |
| **1.75** (`INK.gap`) | **107 / 2 / 1** | **175** |

With 1.75 the modifiers of `owner` (403 of 415), `owner-1231` (96 of 96), `gold`, `real2-dev` (30 of 42), `real2-test` (36 of 41) and `synth` dev (415 of 486) are as before, image by image. `synth` test keeps 389 of 472 with one Chinese window worse and one better, and has one perfect item less (145).

No image of any set has fewer right or more wrong modifiers. **These scores count modifiers only, and the fault is in the properties**, so two more counts were made on the typed lines of `owner` and `owner-1231`:

| | before | after |
| --- | --- | --- |
| Damage lines of weapons read with the right numbers (`synth/tools/props.py`) | 31 of 44 | 39 of 44 |
| All property lines read with the right numbers | 132 of 164 | 140 of 164 |
| Damage, attack speed, critical hit chance and defences after the parser (`synth/tools/weapon.sh`): right / lost / wrong | 93 / 11 / 6 | 100 / 5 / 5 |

- **Cause 1, cold damage.** All seven damage lines with a cold part in these two sets were read wrong. The brightest twelfth of the pixels of each kind of text, median, on a scale of 255 (the contrast floor is 50):

  | Text | Colour in the stream | Grey | Grey with blue at 0.9 | Grey in captures that are not streamed (`gold`) |
  | --- | --- | --- | --- | --- |
  | Cold damage | 45, 69, 96 | 65 | 86 | not measured |
  | Fire damage | 145, 53, 29 | 101 | 101 | |
  | Grey labels | 104, 102, 102 | 103 | 103 | 127 |
  | Unique names, lore | 131, 78, 41 | 92 | 92 | 122 |
  | Modifiers, raised values | 111, 109, 188 | 118 | 170 | 149 |
  | White values | 180, 178, 174 | 178 | 178 | 205 |
  | Rare names, lightning damage | 221, 197, 100 | 193 | 193 | 217 |

  The stream makes all text darker by about a fifth. Cold damage is the only one near the floor; after the stretch it is about 35 of 255. It is lost in the read, not in finding the tooltip, and the gap it leaves splits the row. No capture has chaos damage.
- **Cause 2, "Physical Damage: 46-107".** Its colour is fine and Tesseract read all three words with a confidence of 95. But its boxes of "PHYSICAL" and "DAMAGE:" are too short: the gap between them is 9 px in the picture and about 30 px in the boxes, just over `SEGMENT_GAP` (2.5 word heights of 12 px). The row was cut there, and "DAMAGE:" was the part nearest to the axis.
- **What is done.** A row with letters beside it, in the pixels with blue lifted, is read again alone, when it is centred together with them. The new read counts when it scores more, has more letters and is centred.

Tried. "Damage" is the damage lines of the 30 screenshots with one, 31 of 44 before; the other columns are right modifiers. A single number moves by noise (below), so only steady differences count:

| Candidate | Damage | `owner` 384 | `owner-1231` 83 | `gold` 175 | `real2-dev` 28 | `synth` dev 396 | |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Brightest channel as the grey, everywhere | 34 | | | | | | dropped: breaks 12 property lines that were right |
| Grey plus half the saturation, everywhere | 33 | | | | | | dropped |
| Blue at 0.9 everywhere | 38 | 397 | 96 | 173 | 31 | | dropped: `gold` |
| Blue at 0.75 everywhere | 33 | 397 | 95 | 175 | 27 | | dropped: `real2-dev` |
| Blue at 0.75 everywhere, contrast floor 42 | 41 | 401 | 95 | 173 | 27 | | dropped: `gold`, `real2-dev` |
| Contrast floor 35 instead of 50 for the read | 39 | 387 | 96 | 163 | 29 | | dropped: it lights up "Prefix" and "Suffix" |
| Blue at 0.9 for the read only | 40 | 382 | 88 | 174 | 27 | | dropped |
| Blue at 0.75 and floor 35 for the read only | 40 | 386 | 96 | 171 | 23 | | dropped |
| Blue at 0.9 everywhere, with the second read of a row | 39 | 397 | 96 | 172 | 30 | 404 | dropped: `gold` |
| Second read of a row, brightest channel, floor 50 | 36 | | | | | | dropped: "10-57" became 10-97, "4-25" became 425 |
| Second read of a row, blue at 0.9, floor 50 | 39 | 384 | 83 | 175 | 28 | 404 | dropped: "19-32" became "19 32", which the parser takes for 1932 |
| The same, floor 35, without asking for more letters | 39 | 384 | 83 | 173 | 28 | 398 | dropped: "+27" became "&¥27" |
| **The same, with more letters asked for** | 39 | 384 | 83 | 175 | 28 | 396 | kept |
| Kept, and blue at 0.75 to find the tooltip | 41 | 398 | 92 | 175 | 28 | 408 | not kept, see below |

- **Open: blue lifted to find the tooltip.** The blue modifiers of a stream (118) are just over the 105 that `findTextLines` asks for, and most of the gain on `owner` of the lifts "everywhere" comes from there. No development set got worse. The held-out sets did not confirm it: `real2-test` 39 instead of 40, `synth` test 379 instead of 375 but 154 items instead of 155, 131 perfect instead of 133 and 9 wrong instead of 8; and four images of `owner` lost a modifier, three of them a `%` read as 9. It is worth another look once `%` is read right.
- `owner-1231` holds only reads that failed. Any change that disturbs the picture makes some of them right by chance, so a gain there alone proves nothing.
- Still wrong among the 44 damage lines: a 5 read as `§` and one read as 95, a misread "PhiySICAL DAMAGE.", and two rows that are not in the read at all.

### Rows cut at the side (#324)

2026-12-31. Before is `master` at `133a93be`, after adds `withWholeRows` (`tooltip.ts`) and four parser repairs (`ocr-text.ts`).

| Set | Items | | Item modifiers | | Wrong | | Perfect items | | Median CPU time | |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| | before | after | before | after | before | after | before | after | before | after |
| `owner`, 100 streamed | 93 | 93 of 100 | 382 | 389 of 414 | 5 | 4 | 82 | 89 | 617 ms | 614 ms |
| `owner-1231`, 23 failing reads | 19 | 21 of 22 | 73 | 79 of 92 | 6 | 6 | 9 | 15 | 686 ms | 677 ms |
| `gold`, 37 real | 37 | 37 of 37 | 175 | 175 of 175 | 1 | 1 | 36 | 36 | 467 ms | 452 ms |
| `real2-dev`, 18 real | 9 | 9 of 12 | 28 | 28 of 42 | 2 | 2 | 7 | 7 | 465 ms | 445 ms |
| `real2-test`, 18 real | 9 | 9 of 9 | 40 | 40 of 41 | 1 | 1 | 7 | 7 | 432 ms | 440 ms |
| `synth` dev, 200 drawn | 163 | 164 of 189 | 400 | 403 of 494 | 8 | 7 | 128 | 132 | 569 ms | 559 ms |
| `synth` test, 200 drawn | 154 | 155 of 189 | 373 | 375 of 472 | 7 | 8 | 132 | 133 | 557 ms | 597 ms |

The area that is read, measured on all 200 screenshots of the owner's two logs (`sh ocr-test-data/synth/tools/clip/clip.sh <folder>`, then `clip/report.py <folder> <label>`). A row is cut when its ink runs on to the side of the area:

| Screenshots | | 1920x1080, 176 | 1368x770, 24 | All 200 | Of them with a wrong or missing item, modifier or number |
| --- | --- | --- | --- | --- | --- |
| A row cut at the side | before | 33 | 7 | 40 | 15 |
| | after | 1 | 0 | 1 | 0 |
| A row of the item cut at the side | before | 28 | 5 | 33 | 13 |
| | after | 1 | 0 | 1 | 0 |
| Typed rows above or below the area | before and after | 3 | 1 | 4 | 3, and a gem that is not scored |
| Area off centre by a quarter of its half-width | before and after | 2 | 2 | 4 | 1 |

- **Cause.** The area is made for the rows seen by their shape. The widest row is often not among them, and grey labels are too dim to be seen, so only the values at the right of a property line count and the area is centred beside the tooltip (by 86 px in one read). Of the ten reads that found their item and lost a modifier, nine were cut at the side; the tenth is "1T0 70".
- The three wrong reads with rows above or below the area are not cut: the area is at another place, on ground labels or chat. The gem has a header aligned on the left, which is not centred like the rest.
- The one row still cut is a ground label behind the tooltip.
- A row is replaced only when a word stands across the side. Without that rule the label "Prefix" beside a modifier was joined to it, and `gold` lost a modifier.
- Tried: keeping every word less than 1 word height from the next (`gold` 174), and 0.75 (`owner` 387: a real space was 0.8, the gap before "Prefix" 0.88). No single gap tells the two apart.

### The contrast of the read (#296)

2026-12-24, `read` in `CONTRAST` (`tooltip.ts`) from 70/150 to 50/160. Both sides use the parser of `master` at `e435315d`, so the numbers before differ from those after #281 below. For the drawn sets, before is the stored read of #281 (same vision code) parsed again.

| Set | Items | | Item modifiers | | Wrong | | Perfect items | | Median CPU time | |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| | before | after | before | after | before | after | before | after | before | after |
| `owner`, 100 streamed | 88 | 93 of 100 | 271 | 376 of 414 | 35 | 6 | 41 | 81 | 518 ms | 542 ms |
| of them 1920x1080, 80 | 75 | 74 of 80 | 238 | 299 of 321 | 23 | 3 | 39 | 68 | 526 ms | 542 ms |
| of them 1368x770, 20 | 13 | 19 of 20 | 33 | 77 of 93 | 12 | 3 | 2 | 13 | 490 ms | 554 ms |
| `gold`, 37 real | 37 | 37 of 37 | 175 | 175 of 175 | 1 | 1 | 36 | 36 | 426 ms | 421 ms |
| `real2-dev`, 18 real | 11 | 9 of 12 | 33 | 28 of 42 | 2 | 2 | 6 | 7 | 446 ms | 426 ms |
| `real2-test`, 18 real | 9 | 9 of 9 | 36 | 40 of 41 | 0 | 1 | 7 | 7 | 422 ms | 418 ms |
| `synth` dev, 200 drawn | 159 | 163 of 189 | 395 | 401 of 494 | 13 | 8 | 130 | 129 | 482 ms | 504 ms |
| `synth` test, 200 drawn | 148 | 152 of 189 | 364 | 370 of 472 | 5 | 9 | 129 | 131 | 554 ms | 533 ms |

- 70/150 cut the thin strokes of `%`, `:` and digits in the blue modifier text of a streamed picture. It had been chosen on the 37 images of `gold`, which hardly change between the two.
- `real2-dev` lost the names of two items: a small Chinese one with five modifiers, and an English one with one. The wrong modifier of `gold` is a granted skill that is not in its typed answer.
- With the parser of #295 as well (both changes, read again on 2026-12-24): `owner` 93 of 100 items, 382 of 414 item modifiers, 5 wrong, 82 perfect items, median 520 ms; at 1920x1080 299 of 321 with 3 wrong, at 1368x770 83 of 93 with 2 wrong. `gold` stays at 175 of 175 with the same 1 wrong. Before both changes `owner` had 271 of 414 with 35 wrong and 41 perfect items.
- Tried on `owner` and `gold`: 60/155 (330 of 414 with 16 wrong; 175 of 175) and 50/150 (359 of 414 with 7 wrong; 172 of 175). On a few screenshots of `owner`, 0/255 and enlarging the 1368x770 captures first were worse.

### More sets, and every language (#281)

Before is `master` at `5c95b054` (#277), after is #281. Not the same numbers of items and modifiers count in each half of `real2-dev` (13 and 48 before, 12 and 42 after): only what the same code reads from the typed text counts, and that changed for one item.

| Set | Items | | Item modifiers | | Wrong | | Perfect items | | Median CPU time | |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| | before | after | before | after | before | after | before | after | before | after |
| `gold`, 37 real | 37 | 37 of 37 | 171 | 175 of 175 | 0 | 0 | 36 | 37 | 746 ms | 421 ms |
| `real2-dev`, 18 real | 9 of 13 | 11 of 12 | 26 of 48 | 33 of 42 | 1 | 0 | 7 | 8 | 704 ms | 450 ms |
| `real2-test`, 18 real | 8 | 9 of 9 | 36 | 36 of 41 | 2 | 0 | 6 | 7 | 730 ms | 432 ms |
| `synth` dev, 200 drawn | 97 | 159 of 189 | 186 | 395 of 494 | 0 | 13 | 61 | 130 | 1434 ms | 482 ms |
| `synth` test, 200 drawn | 101 | 148 of 189 | 188 | 364 of 472 | 0 | 5 | 70 | 129 | 1396 ms | 554 ms |

In `real2-test` the lines with the right values fell from 89 to 82 of 94. Most of it is one screenshot cut off at its left edge, which a whole game window cannot be; the rest is single characters in small Chinese and Japanese text.

The wrong modifiers of the drawn sets are nearly all a `%` read as `9` ("41%" as 419), mostly in Japanese and Chinese. The real captures of these sets have none; three lines of the owner's log do (below).

`synth` test by language, after #281 (19 items at most in most languages):

| | en | fr | ru | pt | de | es | th | ko | ja | cmn-Hant |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Items | 19 | 18 | 17 | 16 | 15 | 15 | 15 | 13 | 11 | 9 |
| Modifiers | 43 of 44 | 48 of 48 | 49 of 49 | 41 of 46 | 41 of 54 | 37 of 52 | 37 of 48 | 27 of 46 | 21 of 39 | 20 of 46 |

Before #281 the Japanese and Chinese sets had no item right, the Korean one had one, and Thai had 3 of 48 modifiers.

The parser alone, on every fourth modifier with random misreadings (`parser-compare/noise.local.test.ts`): with two wrong letters and a mark, English goes from 232 to 1,133 of 1,145 right, Korean from 159 to 893, Japanese from 131 to 1,078 of 1,125. With spaces between the characters Japanese goes from 26 to 1,125, Korean from 125 to 1,068, Thai from 44 to 1,136. Without its accents French goes from 793 to 1,159. 0 to 3 of each about 1,100 become another modifier, most of them another spelling of the same one.

### The owner's log (#295)

`owner-log-2026-12-24/` holds the app's own log of 148 reads in English on the owner's Mac, with the text of 100 of them typed from the screenshots. Only the parser is measured, on the logged lines. "Invented" are modifiers the item does not have; the two left are "On Corruption, Item gains two Enchantments". For the other 25 of the 403 modifiers no item was found.

| Date | Code | Right | Lost | Other value | Invented |
| --- | --- | --- | --- | --- | --- |
| 2026-12-24 | before | 270 of 403 | 75 | 33 | 10 |
| 2026-12-24 | after (`ocr-text.ts`) | 319 of 403 | 33 | 26 | 2 |

- A property without its colon ("PHYSICAL DAMAGE. 135-317") lost its value as a mark and became "No Physical Damage", which ended the properties and then the tooltip. Eight of the invented modifiers were this one.
- In Korean, Japanese and Thai "Armour 26" is the text of a modifier as well as a property without its colon, so an exact modifier text and a value with a plus sign are never read as a property.
- The word "to" is often read as "10". It is corrected only when the percent sign of the modifier was read too: "+379 10 LIGHTNING RESISTANCE" stays unknown instead of becoming 379%.
- Never leaving out a number beside a misread modifier lost 11 modifiers of the drawn sets, where a number of the background stands after the line. A number after the modifier is still left out when the modifier has another.

The lines kept from #281, parsed again: `gold` 175 of 175, `real2-dev` 33 of 42, `real2-test` 36 of 41 and `synth` dev 395 of 494 are the same before and after; `synth` test goes from 364 to 366 of 472 and from 5 wrong to 2.

### Until #271

The third row was made by looking at what this same set still lost, so it says more about these 37 items than about the next one. It was checked on other text too:

- The lines saved of the 335 images: 14 results changed, each to the item the lines name, and no text without an item became one.
- Every item name and modifier of the game data in capitals, in the ten app languages (below).

| Language | Uniques found | | Base types found | | Modifiers kept | |
| --- | --- | --- | --- | --- | --- | --- |
| | before | #271 | before | #271 | before | #271 |
| English | 894 | 894 of 894 | 2512 | 2512 of 2512 | 4574 | 4720 of 4730 |
| Korean | 610 | 891 of 894 | 2132 | 2502 of 2507 | 4599 | 4610 of 4613 |
| Chinese | 747 | 891 of 893 | 2487 | 2516 of 2516 | 4408 | 4409 of 4410 |
| Japanese | 844 | 894 of 894 | 2506 | 2510 of 2510 | 4626 | 4635 of 4636 |
| German | 867 | 891 of 891 | 2491 | 2505 of 2505 | 4616 | 4718 of 4721 |

Russian, Spanish, French, Portuguese and Thai lost no name and no modifier. This sweep is text in, text out: it shows what the parser does with a perfect read, not how well a language is read. Its two scripts are in `ocr-test-data/parser-compare/`; they need the older `ocr-text.ts` beside the new one as `ocr-text-old.ts`.

The second row was also compared by eye on ten captures in Russian, Korean and Traditional Chinese, which no number was chosen on: it read more rows of the tooltip and fewer marks in all but one, where the base type in Chinese was lost. It took up to 0.65 s longer on them.

## What was learned

- The recognizer is good. When it gets the right area with its text at the right height, it reads nearly every modifier. The losses were in what the app did before and after.
- **Confidence.** Tesseract gives every word a confidence. Real words have about 96 (median), letters made of the background about 46. The app did not use it.
- **Text height.** The text of the images is 13 to 32 px tall and was always doubled. With its words 36 px tall the read is better, for every contrast tried.
- **Red.** Pure red has a brightness of about 63 of 255. Any contrast that removes the background also removed `Corrupted`, so red counts for at least 0.7 of its value.
- **Noise.** Moving the pixels of the enlarged image by a quarter of a pixel, which cannot matter, changed the item score from 136 to 128 of 175. A change of less than about 10 says nothing on this set.
- **Words of two letters.** The parser took a word of fewer than three letters for a mark of the background. Many Korean and Chinese words are shorter, so a third of the Korean uniques could never be found. An English set cannot show this.
- **A part that looks like a whole.** "Ring" is a base type and the class line under every ring, and the first lines of a long modifier can be a shorter modifier. The longer match has to be tried first.
- **Large windows.** No capture is of a 4K game window. Two captures of 1080 and 1440 px, scaled up to 3840x2160, took 3.3 and 5.4 s with the first read at full size, and 1.6 and 1.3 s with it at half size (1.7 and 1.6 s before #270).

- **The dark box.** The shape of the text alone (light strokes in centred lines) also fits chat, quest lists and panels. The tooltip is the one with a dark box behind it. With that weight the tooltip is found in 186 of the 200 drawn windows instead of 166, in about 20 ms. An image that is washed out everywhere has no dark box, so the weight never goes to zero.
- **One read.** When the tooltip is found from the pixels, Tesseract reads its area once. Reading the whole window first took most of the time.
- **Ornaments.** The marks at the sides of the title made Tesseract drop the base type line. A row that is seen in the pixels but not read is read alone.
- **Compare letters only.** Accents, marks and spaces are what a small read loses first. No two texts of the game data differ in those alone, so the parser compares without them.
- **Letters weigh differently.** One Korean syllable or Chinese character says as much as two or three Latin letters. Splitting a syllable into its parts counted one misreading as three, and the same limit for all scripts could turn "more" into "less".

Tried and rejected in #281: more unread lines in a row before the modifiers end (text below the tooltip became modifiers); a required distance to the second best text (the noise test shows nothing for it to catch); cutting a `9` off any value whose `%` is missing (it breaks real values such as 120, and nothing in the line tells "+379" for 37% from a real 379. Real captures have the misreading too: reads 66, 145 and 147 of the owner's log. It stays rejected).

Left: Japanese, Chinese and Korean title lines and small text. Real captures of them decide whether the game's font has the same problem.

Tried and rejected before, all on the 37 images: the brightest channel as the grey value (it lifts the blue background too; tried again with streamed captures in the table of 2026-12-31 above); page modes 4 and 11 for the second read, and 4, 6, 11 and 12 for the first (worse, or within the noise: see the noise below); a second area of 15 word heights above and below instead of 25 (worse); contrast without the fixed text height (no steady gain).
