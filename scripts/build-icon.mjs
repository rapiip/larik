import { chromium } from "playwright";
import { readFile, writeFile } from "node:fs/promises";

const source = await readFile(new URL("../public/mark.svg", import.meta.url));
const sizes = [
  16, 20, 24, 28, 32, 36, 40, 48, 56, 60, 64, 72, 80, 96, 120, 128, 144, 160,
  192, 224, 256,
];
const directory = Buffer.alloc(6 + sizes.length * 16);
directory.writeUInt16LE(1, 2);
directory.writeUInt16LE(sizes.length, 4);
const frames = [];
let offset = directory.length;
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage();
  await page.evaluate(
    async (src) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      // Rasterize the vector once at 8x the largest Windows frame.
      const master = document.createElement("canvas");
      master.width = master.height = 2048;
      master.getContext("2d").drawImage(img, 0, 0, 2048, 2048);
      window.renderIcon = (size) => {
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = size;
        const ctx = canvas.getContext("2d");
        ctx.imageSmoothingQuality = "high";
        ctx.drawImage(master, 0, 0, size, size);
        return canvas.toDataURL().split(",")[1];
      };
    },
    "data:image/svg+xml;base64," + source.toString("base64"),
  );

  for (const [i, size] of sizes.entries()) {
    const png = Buffer.from(
      await page.evaluate((n) => window.renderIcon(n), size),
      "base64",
    );
    const entry = 6 + 16 * i;
    // ICO stores 256 as zero in each one-byte dimension.
    directory[entry] = directory[entry + 1] = size % 256;
    directory.writeUInt16LE(1, entry + 4);
    directory.writeUInt16LE(32, entry + 6);
    directory.writeUInt32LE(png.length, entry + 8);
    directory.writeUInt32LE(offset, entry + 12);
    frames.push(png);
    offset += png.length;
  }
  await writeFile(
    new URL("../public/larik.ico", import.meta.url),
    Buffer.concat([directory, ...frames]),
  );
} finally {
  await browser.close();
}
