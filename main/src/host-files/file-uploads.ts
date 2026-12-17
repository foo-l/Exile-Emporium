import path from "path";
import crypto from "crypto";
import fs from "fs";
import { app } from "electron";
import type { Server } from "http";
import { refuseOthers, resolveInside, serveFile } from "./requestGuards";

export function addFileUploadRoutes(server: Server) {
  const uploadsPath = path.join(app.getPath("userData"), "apt-data", "files");

  server.addListener("request", (req, res) => {
    if (req.method !== "GET" || !req.url?.startsWith("/uploads/")) return;
    if (refuseOthers(req, res)) return;

    serveFile(
      resolveInside(uploadsPath, req.url.slice("/uploads".length)),
      res,
    );
  });

  server.addListener("request", (req, res) => {
    if (req.method !== "POST" || !req.url?.startsWith("/uploads/")) return;
    if (refuseOthers(req, res)) return;

    const chunks: Buffer[] = [];
    let size = 0;
    req.on("data", (chunk: Buffer) => {
      if (size > 16_000_000) {
        return req.destroy();
      }
      chunks.push(chunk);
      size += chunk.length;
    });
    req.once("end", () => {
      const contents = Buffer.concat(chunks);
      const hash = crypto.createHash("md5").update(contents).digest("hex");
      // the query and fragment are not part of the name, as in resolveInside
      const filename = `${hash}${path.extname(req.url!.split(/[?#]/)[0])}`;

      try {
        fs.mkdirSync(uploadsPath, { recursive: true });
        fs.writeFileSync(path.join(uploadsPath, filename), contents);
      } catch {
        // a full disk or a locked folder: the request fails instead of never ending
        res.writeHead(500);
        res.end();
        return;
      }

      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify({ name: filename }));
    });
  });
}
