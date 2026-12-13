/**
 * Build mobile preview frames from supplied desktop PNGs when live capture is unavailable.
 * Scales each capture to mobile width (390px) — full composition, not a tight center crop.
 */

import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC_DIR = path.join(ROOT, "assets", "images", "websites");
const OUT_DIR = path.join(ROOT, "assets", "images", "websites-mobile");

/** Desktop PNG → mobile slug (matches capture-website-mobile.mjs) */
const MAP = [
  ["matembo.png", "matembo", { focal: "attention" }],
  ["wildgaze.png", "wildgaze", { focal: "attention" }],
  ["Safari and bush retreats.png", "safari-bush-retreats", { focal: "centre" }],
  ["er tours.png", "er-tours", { focal: "attention" }],
  ["ramikasafaris.png", "ramikasafaris", { focal: "attention" }],
  ["endemuic birds.png", "endemic-birds", { focal: "left" }],
  ["igeleke.png", "igeleke", { focal: "attention" }],
  ["meleji-house-Arusha.png", "meleji", { focal: "centre", nearMobile: true }],
];

const MOBILE_W = 390;
const MOBILE_H = 844;

await fs.mkdir(OUT_DIR, { recursive: true });

for (const [file, slug, options] of MAP) {
  const src = path.join(SRC_DIR, file);
  const out = path.join(OUT_DIR, `${slug}.webp`);
  try {
    await fs.access(out);
    console.log(`${slug}: keep existing capture`);
    continue;
  } catch {
    /* generate */
  }
  try {
    await fs.access(src);
  } catch {
    console.warn(`skip ${slug}: missing ${file}`);
    continue;
  }

  const meta = await sharp(src).metadata();
  const srcW = meta.width ?? MOBILE_W;
  const srcH = meta.height ?? MOBILE_H;

  if (options.nearMobile && srcW <= 520) {
    await sharp(src)
      .resize(MOBILE_W, MOBILE_H, { fit: "cover", position: "top" })
      .webp({ quality: 88 })
      .toFile(out);
    console.log(`${slug}: near-mobile source → cover`);
    continue;
  }

  const scaledH = Math.round((srcH / srcW) * MOBILE_W);

  if (scaledH >= MOBILE_H) {
    const position =
      options.focal === "left"
        ? "left top"
        : options.focal === "centre"
          ? "centre top"
          : "attention";
    await sharp(src)
      .resize(MOBILE_W, MOBILE_H, { fit: "cover", position })
      .webp({ quality: 88 })
      .toFile(out);
    console.log(`${slug}: scaled width + top crop`);
    continue;
  }

  const scaled = await sharp(src).resize(MOBILE_W, scaledH, { fit: "fill" }).png().toBuffer();
  const padTop = 0;
  const padBottom = MOBILE_H - scaledH;
  const { dominant } = await sharp(src).resize(40, 40, { fit: "cover" }).stats();
  const r = Math.round(dominant.r);
  const g = Math.round(dominant.g);
  const b = Math.round(dominant.b);

  await sharp({
    create: {
      width: MOBILE_W,
      height: MOBILE_H,
      channels: 3,
      background: { r, g, b },
    },
  })
    .composite([{ input: scaled, top: padTop, left: 0 }])
    .webp({ quality: 88 })
    .toFile(out);
  console.log(`${slug}: scaled to ${MOBILE_W}×${scaledH}, letterbox`);
}

console.log("Fallback mobile previews done.");