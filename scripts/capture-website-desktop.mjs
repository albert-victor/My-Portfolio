/**
 * Capture desktop viewport hero screenshots for live sites.
 * Output: assets/images/websites-desktop/<slug>.webp
 */

import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { chromium } from "playwright";

const ROOT = path.resolve(import.meta.dirname, "..");
const OUT_DIR = path.join(ROOT, "assets", "images", "websites-desktop");

const DESKTOP_W = 1280;
const DESKTOP_H = 800;

const TARGETS = [
  { slug: "matembo", url: "https://matembosafaris.com/" },
  { slug: "wildgaze", url: "https://www.wildgazesafaris.co.tz/" },
  { slug: "safari-bush-retreats", url: "https://safariandbushretreats.com/" },
  { slug: "er-tours", url: "https://erlgsafaris.co.tz/" },
  { slug: "ramikasafaris", url: "https://ramikasafari.co.tz/", readyText: "RAMIKA", settleMs: 12000 },
  { slug: "igeleke", url: "https://7e6fac53.bamboo-village.pages.dev/" },
  {
    slug: "endemic-birds",
    url: "https://endemic-birds.mwamalumbilialbart.workers.dev/",
  },
  { slug: "meleji", url: "https://meleji.mwamalumbilialbart.workers.dev/" },
];

const refresh = new Set(
  process.argv
    .filter((arg) => arg.startsWith("--refresh="))
    .flatMap((arg) => arg.slice("--refresh=".length).split(","))
    .filter(Boolean),
);
const refreshAll = process.argv.includes("--refresh-all");

async function waitForRealPage(page, { readyText = "", settleMs = 2500 } = {}) {
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    const state = await page.evaluate((needle) => {
      const text = document.body?.innerText ?? "";
      const blocked = /being verified|please wait while your request|just a moment|checking your browser/i.test(
        text,
      );
      const hasShell = Boolean(
        document.querySelector("main, nav a, header img, h1, .hero, [class*='hero']"),
      );
      const hasCopy = needle
        ? text.toUpperCase().includes(String(needle).toUpperCase())
        : text.replace(/\s+/g, " ").trim().length > 80;
      const painted = [...document.images].some((img) => img.complete && img.naturalWidth > 80);
      return { blocked, ready: hasShell && hasCopy && painted };
    }, readyText);
    if (!state.blocked && state.ready) {
      await page.waitForTimeout(settleMs);
      return true;
    }
    await page.waitForTimeout(2500);
  }
  return false;
}

async function isBlankShot(filePath) {
  const { data, info } = await sharp(filePath)
    .resize(160, 160, { fit: "cover" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const pixels = data.length / info.channels;
  let sum = 0;
  let sumSq = 0;
  for (let i = 0; i < data.length; i += info.channels) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    sum += lum;
    sumSq += lum * lum;
  }
  const mean = sum / pixels;
  const variance = sumSq / pixels - mean * mean;
  return variance < 180;
}

async function isChallengeShot(filePath) {
  const { data, info } = await sharp(filePath)
    .resize(200, 200, { fit: "cover" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  let light = 0;
  const pixels = data.length / info.channels;
  for (let i = 0; i < data.length; i += info.channels) {
    const lum = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    if (lum > 235) light += 1;
  }
  return light / pixels > 0.82;
}

await fs.mkdir(OUT_DIR, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: ["--disable-http2"],
});

for (const { slug, url, readyText, settleMs } of TARGETS) {
  const outPath = path.join(OUT_DIR, `${slug}.webp`);
  if (!refreshAll && !refresh.has(slug)) {
    try {
      await fs.access(outPath);
      console.log(`→ ${slug}: already exists, skip`);
      continue;
    } catch {
      /* capture */
    }
  }

  const context = await browser.newContext({
    viewport: { width: DESKTOP_W, height: DESKTOP_H },
    deviceScaleFactor: 1,
    locale: "en-US",
    ignoreHTTPSErrors: true,
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  });
  const page = await context.newPage();
  page.setDefaultTimeout(120_000);

  try {
    console.log(`→ ${slug}: ${url}`);
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 120_000 });
    const ready = await waitForRealPage(page, { readyText, settleMs });
    if (!ready) {
      throw new Error("timed out waiting for page content");
    }
    const pngPath = `${outPath}.tmp.png`;
    await page.screenshot({ path: pngPath, type: "png", fullPage: false });
    if (await isChallengeShot(pngPath)) {
      throw new Error("challenge page detected");
    }
    if (await isBlankShot(pngPath)) {
      throw new Error("blank / empty frame");
    }
    await sharp(pngPath)
      .resize(DESKTOP_W, DESKTOP_H, { fit: "cover", position: "top" })
      .webp({ quality: 88 })
      .toFile(outPath);
    await fs.unlink(pngPath);
    console.log(`  saved ${path.relative(ROOT, outPath)}`);
  } catch (error) {
    console.warn(`  skipped (${error.message?.split("\n")[0]})`);
  } finally {
    await page.close();
    await context.close();
  }
}

await browser.close();
console.log("\nDone.");