/**
 * Regenerates the site's favicon, app icons and default share image.
 *
 *   node scripts/brand/generate.cjs
 *
 * Needs Playwright with Chromium (`npm i -D playwright && npx playwright install chromium`).
 * To use your own logo, replace footprint.svg (a 64x64 drawing) and edit share-card.html,
 * then run this again and commit the files it writes:
 *   src/app/favicon.ico, icon.svg, apple-icon.png, opengraph-image.png, twitter-image.png
 *   public/icons/icon-192.png, icon-512.png, icon-maskable-512.png
 */
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require("playwright");

const root = path.resolve(__dirname, "../..");
const NAVY = "#123a63";
const mark = fs
  .readFileSync(path.join(__dirname, "footprint.svg"), "utf8")
  .replace(/<!--[\s\S]*?-->/g, "")
  .trim();

/** Icon SVG. `radius` rounds the tile (0 = full bleed); `scale` shrinks the footprint for maskable safe zones. */
function iconSvg({ radius = 14, scale = 1 } = {}) {
  const inner = scale === 1 ? mark : `<g transform="translate(32 32) scale(${scale}) translate(-32 -32)">${mark}</g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="${radius}" fill="${NAVY}"/>${inner}</svg>`;
}

/** Packs PNG buffers into a .ico (PNG-compressed entries, supported by every current browser). */
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const dir = images.map(({ size, png }) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0);
    e.writeUInt8(size >= 256 ? 0 : size, 1);
    e.writeUInt16LE(1, 4);
    e.writeUInt16LE(32, 6);
    e.writeUInt32LE(png.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += png.length;
    return e;
  });
  return Buffer.concat([header, ...dir, ...images.map((i) => i.png)]);
}

async function main() {
  const browser = await chromium.launch();
  const page = await browser.newPage({ deviceScaleFactor: 1 });

  async function renderSvg(svg, size) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<html><body style="margin:0;background:transparent">${svg.replace("<svg ", `<svg width="${size}" height="${size}" `)}</body></html>`,
    );
    return page.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  }

  const out = (rel, data) => {
    const file = path.join(root, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, data);
    console.log("wrote", rel);
  };

  const tile = iconSvg();
  out("src/app/icon.svg", tile + "\n");
  out("src/app/favicon.ico", ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, png: await renderSvg(tile, size) })))));
  // iOS rounds the corners itself and shows black behind transparency, so this one is full bleed.
  out("src/app/apple-icon.png", await renderSvg(iconSvg({ radius: 0 }), 180));
  out("public/icons/icon-192.png", await renderSvg(tile, 192));
  out("public/icons/icon-512.png", await renderSvg(tile, 512));
  // Android masks this to a circle or squircle; keep the footprint inside the central 80%.
  out("public/icons/icon-maskable-512.png", await renderSvg(iconSvg({ radius: 0, scale: 0.78 }), 512));

  const card = fs
    .readFileSync(path.join(__dirname, "share-card.html"), "utf8")
    .replace("__MARK__", mark)
    .replace("__PRINT__", mark.replace(/#e5482d/g, "#fff"));
  const tmp = path.join(__dirname, ".share-card.render.html");
  fs.writeFileSync(tmp, card);
  await page.setViewportSize({ width: 1200, height: 630 });
  await page.goto("file://" + tmp);
  await page.evaluate(() => document.fonts.ready);
  const png = await page.screenshot({ clip: { x: 0, y: 0, width: 1200, height: 630 } });
  fs.unlinkSync(tmp);
  out("src/app/opengraph-image.png", png);
  out("src/app/twitter-image.png", png);

  await browser.close();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
