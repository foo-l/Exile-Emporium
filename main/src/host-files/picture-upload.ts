import { nativeImage } from "electron";
import type { Server } from "http";
import { MAX_PICTURE_BYTES, pictureProblem } from "../vision/picture-file";
import type { Picture } from "../platform/GameServices";
import { refuseOthers } from "./requestGuards";

type PictureRefusal = "busy" | "ocr-off";

export interface PictureReader {
  pictureRefusal: () => PictureRefusal | undefined;
  readPastedPicture: (picture: Picture) => "started" | PictureRefusal;
}

const STATUS = { "started": 200, "busy": 409, "ocr-off": 400 };

/** A picture the player gave; it is read in memory and never written to disk. */
export function addPictureRoute(server: Server, reader: PictureReader) {
  server.addListener("request", (req, res) => {
    if (req.method !== "POST" || req.url !== "/read-picture") return;
    if (refuseOthers(req, res)) return;
    const refusal = reader.pictureRefusal();
    if (refusal) {
      // Node drains the body that nothing listens for
      res.statusCode = STATUS[refusal];
      res.end();
      return;
    }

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
          : decodeAndRead(Buffer.concat(chunks), reader);
      res.end();
    });
  });
}

/** The HTTP status of the answer. */
function decodeAndRead(bytes: Buffer, reader: PictureReader): number {
  if (pictureProblem(bytes)) return 400;
  // another upload can have started while this one arrived
  const refusal = reader.pictureRefusal();
  if (refusal) return STATUS[refusal];
  const image = nativeImage.createFromBuffer(bytes);
  if (image.isEmpty()) return 400;
  const { width, height } = image.getSize();
  const data = image.toBitmap();
  if (data.length !== width * height * 4) return 400;
  return STATUS[reader.readPastedPicture({ width, height, data })];
}
