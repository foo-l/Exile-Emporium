// No npm import here: main/specs/item-code.test.ts runs this file without docs/node_modules.

/** More compressed bytes than this do not get a code: it would be too large for a screen. */
export const MAX_PAYLOAD_BYTES = 1800;

/**
 * What the QR code holds: "EE1:" and the raw-deflate bytes of the UTF-8 text,
 * one character per byte. The app reads it in main/src/vision/item-code.ts.
 * @param {string} text
 */
export async function itemPayload(text) {
  const deflated = new Blob([text])
    .stream()
    .pipeThrough(new CompressionStream("deflate-raw"));
  const bytes = new Uint8Array(await new Response(deflated).arrayBuffer());
  return "EE1:" + Array.from(bytes, (byte) => String.fromCharCode(byte)).join("");
}
