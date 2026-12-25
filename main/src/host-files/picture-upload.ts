import { nativeImage } from "electron";
import type { Server } from "http";
import { MAX_PICTURE_BYTES, pictureProblem } from "../vision/picture-file";
import type { Screenshot } from "../platform/GameServices";
import { refuseOthers } from "./requestGuards";

export type PictureRead = (
  picture: Screenshot,
) => "started" | "busy" | "ocr-off";

/** A picture the player gave; it is read in memory and never written to disk. */
export function addPictureRoute(server: Server, readPicture: PictureRead) {
  server.addListener("request", (req, res) => {
    if (req.method !== "POST" || req.url !== "/read-picture") return;
    if (refuseOthers(req, res)) return;

    let chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      size += chunk.length;
      // past the limit the rest is drained and dropped, so the answer arrives
      if (size > MAX_PICTURE_BYTES) chunks = [];
      else chunks.push(chunk);
    });
    req.once("end", () => {
      res.statusCode =
        size > MAX_PICTURE_BYTES
          ? 413
          : decodeAndRead(Buffer.concat(chunks), readPicture);
      res.end();
    });
  });
}

/** The HTTP status of the answer. */
function decodeAndRead(bytes: Buffer, readPicture: PictureRead): number {
  if (pictureProblem(bytes)) return 400;
  const image = nativeImage.createFromBuffer(bytes);
  if (image.isEmpty()) return 400;
  const { width, height } = image.getSize();
  const data = image.toBitmap();
  if (data.length !== width * height * 4) return 400;
  const outcome = readPicture({
    width,
    height,
    data,
    toPNG: () => image.toPNG(),
  });
  return { "started": 200, "busy": 409, "ocr-off": 400 }[outcome];
}
