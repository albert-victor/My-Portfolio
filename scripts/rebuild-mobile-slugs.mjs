/**
 * Rebuild selected mobile webp frames from desktop PNGs (hero-fill letterbox).
 * Usage: node scripts/rebuild-mobile-slugs.mjs ramikasafaris igeleke
 */

import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const SRC_DIR = path.join(ROOT, "assets", "images", "websites");
const OUT_DIR = path.join(ROOT, "assets", "images", "websites-mobile");

const FILE_BY_SLUG = {
  ramikasafaris: { file: "ramikasafaris.png", position: "top" },
  igeleke: { file: "igeleke.png", strip: "left" },
};

const MOBILE_W = 390;
const MOBILE_H = 844;

const slugs = process.argv.slice(2);
if (!slugs.length) {
  console.error("Pass slug(s): ramikasafaris igeleke …");
  process.exit(1);
}

async function buildMobileFromPng(slug) {
  const entry = FILE_BY_SLUG[slug];
  if (!entry) {
    console.warn(`skip ${slug}: unknown slug`);
    return;
  }
  const src = path.join(SRC_DIR, entry.file);
  const out = path.join(OUT_DIR, `${slug}.webp`);
  const meta = await sharp(src).metadata();
  const srcW = meta.width ?? MOBILE_W;
  const srcH = meta.height ?? MOBILE_H;
  if (entry.strip === "left") {
    const cropW = Math.round(srcH * (MOBILE_W / MOBILE_H));
    await sharp(src)
      .extract({ left: 0, top: 0, width: cropW, height: srcH })
      .resize(MOBILE_W, MOBILE_H, { fit: "fill" })
      .webp({ quality: 90 })
      .toFile(out);
    console.log(`${slug}: left strip ${cropW}px → ${MOBILE_W}x${MOBILE_H}`);
    return;
  }

  await sharp(src)
    .resize(MOBILE_W, MOBILE_H, { fit: "cover", position: entry.position ?? "top" })
    .webp({ quality: 90 })
    .toFile(out);
  console.log(`${slug}: cover ${MOBILE_W}x${MOBILE_H} (${entry.position ?? "top"})`);
}

await fs.mkdir(OUT_DIR, { recursive: true });
for (const slug of slugs) {
  await buildMobileFromPng(slug);
}