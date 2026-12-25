---
title: Item text as a QR code
description: Turns a copied item into a QR code that Exile Emporium reads from the screen, for GeForce NOW.
---

<script client>
import qrcode from "qrcode-generator";
import { itemPayload, MAX_PAYLOAD_BYTES } from "../.vitepress/qr-payload.js";

const QUIET_ZONE = 4;
const MODULE_CSS_PIXELS = 5;

const box = document.getElementById("qr-text");
const status = document.getElementById("qr-status");
const canvas = document.getElementById("qr-code");

function draw(payload) {
  const code = qrcode(0, "M");
  code.addData(payload, "Byte");
  code.make();
  const count = code.getModuleCount();
  // whole screen pixels for each module, so that its edges stay sharp
  const scale = window.devicePixelRatio;
  const size = Math.ceil(MODULE_CSS_PIXELS * scale);
  const side = (count + 2 * QUIET_ZONE) * size;
  canvas.width = side;
  canvas.height = side;
  canvas.style.width = `${side / scale}px`;
  const context = canvas.getContext("2d");
  context.fillStyle = "#fff";
  context.fillRect(0, 0, side, side);
  context.fillStyle = "#000";
  for (let row = 0; row < count; row++) {
    for (let column = 0; column < count; column++) {
      if (!code.isDark(row, column)) continue;
      context.fillRect((column + QUIET_ZONE) * size, (row + QUIET_ZONE) * size, size, size);
    }
  }
}

async function update() {
  const text = box.value;
  canvas.hidden = true;
  status.textContent = "";
  if (!text.trim()) return;
  let payload;
  try {
    payload = await itemPayload(text);
  } catch {
    status.textContent = "This browser cannot make the code. Try a newer browser.";
    return;
  }
  // a newer text has its own update
  if (text !== box.value) return;
  if (payload.length > MAX_PAYLOAD_BYTES) {
    status.textContent = "This text is too long for one QR code. Paste the text of one item only.";
    return;
  }
  draw(payload);
  canvas.hidden = false;
  status.textContent = "Keep the whole code on the screen and press the price-check hotkey.";
  canvas.scrollIntoView({ block: "nearest" });
}

// the next item replaces the last one
box.addEventListener("paste", () => box.select());
box.addEventListener("input", update);
// a browser may keep the text over a reload
update();
</script>

<style>
/* a long item's code is wider than the text column, which would cut it off */
article:has(#qr-code) {
  overflow: visible;
}
#qr-text {
  display: block;
  width: 100%;
  padding: 0.5rem;
  border: 1px solid #6b7280;
}
</style>

# Item text as a QR code

In a GeForce NOW session the text you copy in the game may not reach your computer. This page turns it into a QR code, and Exile Emporium reads the code from your screen: the exact text, without text recognition.

Open this page in a browser **inside the stream**, for example the browser of the Steam overlay. **Experimental screen OCR fallback** must be on in the app, in Settings → General.

1. Copy the item in the game: point at it and press `Ctrl + C`.
2. Paste it into the box below. The code appears under the box.
3. With the whole code visible, press the app's price-check hotkey. That press tries to copy an item as usual.
4. When the app asks for it, press the hotkey again. That press reads the screen and finds the code.

<label for="qr-text">Item text</label>
<textarea id="qr-text" rows="6" spellcheck="false" autocomplete="off"></textarea>
<p id="qr-status" role="status"></p>
<canvas id="qr-code" role="img" aria-label="QR code of the item text" hidden></canvas>

The page makes the code in your browser. It sends the text nowhere and does not store it.

**Not tried:** this has not been used in a GeForce NOW session. The stream is compressed video, and a blurred or compressed code may not be found; the app then reads the screen with text recognition as before.

The code is drawn with [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase, MIT licence. "QR Code" is a registered trademark of DENSO WAVE INCORPORATED.
