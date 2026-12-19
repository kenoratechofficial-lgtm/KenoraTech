import { writeFile } from "node:fs/promises";
import sharp from "sharp";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const publicDirectory = fileURLToPath(new URL("../client/public/", import.meta.url));
const logo = sharp(resolve(publicDirectory, "kenora-tech-logo.png"));
const sizes = [16, 32, 192, 512];
const icons = await Promise.all(sizes.map(async size => {
  const png = await logo.clone().resize(size, size, { fit: "contain" }).png().toBuffer();
  await writeFile(resolve(publicDirectory, `${size <= 32 ? "favicon" : "icon"}-${size}x${size}.png`), png);
  return png;
}));

// The ICO directory points to the two original PNG streams for small browser tabs.
const directory = Buffer.alloc(6 + 2 * 16);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(2, 4);
let offset = directory.length;
for (const i of [0, 1]) {
  const entry = 6 + i * 16;
  directory[entry] = directory[entry + 1] = sizes[i];
  directory.writeUInt16LE(1, entry + 4);
  directory.writeUInt16LE(32, entry + 6);
  directory.writeUInt32LE(icons[i].length, entry + 8);
  directory.writeUInt32LE(offset, entry + 12);
  offset += icons[i].length;
}
await writeFile(resolve(publicDirectory, "favicon.ico"), Buffer.concat([directory, ...icons.slice(0, 2)]));
