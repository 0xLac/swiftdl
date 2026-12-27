// Makes the README's pictures of the app (docs/assets) from its real UI.
// Run `npm run build` in app/ first.
//
//   node readme.mjs            everything
//   node readme.mjs app        the main window and the command list
//   node readme.mjs cards      the download card
//   node readme.mjs demo       demo.gif, a stretch of the launch film
//   node readme.mjs youtube    youtube.gif, likewise
//   node readme.mjs store      the Firefox Add-ons listing (docs/store/firefox)

import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";
import { findBrowser, serve } from "./server.mjs";

const here = dirname(fileURLToPath(import.meta.url)), assets = join(here, "../docs/assets");
const only = process.argv.slice(2), wants = (k) => !only.length || only.includes(k);
const FFMPEG = process.env.FFMPEG || [join(process.env.APPDATA || "", "com.swiftdl.app/tools/ffmpeg/ffmpeg.exe")].find(existsSync) || "ffmpeg";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({ executablePath: findBrowser(), headless: true, args: ["--hide-scrollbars", "--force-color-profile=srgb", "--font-render-hinting=none"] });
const { server, origin } = await serve();

async function open(path, theme, viewport) {
  const page = await browser.newPage();
  page.on("pageerror", (e) => { throw e; });
  await page.evaluateOnNewDocument(() => Object.defineProperty(screen, "availHeight", { value: 1040 }));
  await page.setViewport({ height: 820, ...viewport });
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: theme }]);
  await page.goto(`${origin}/app/dist/${path}`, { waitUntil: "networkidle0" });
  await wait(500);
  return page;
}

// The simulated app saves to the film's folder; pictures show a neutral one.
const neutral = (page) => page.evaluate(() => {
  const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = walk.nextNode()); ) if (n.data.includes("Users\\Harsh")) n.data = n.data.replace("Users\\Harsh", "Users\\you");
});

/** The main window, busy, with its first download opened. */
async function showcase(page) {
  await page.evaluate(async () => {
    for (let i = 0; i < 40; i++) { window.__video.step(); await new Promise((r) => setTimeout(r, 0)); }
    document.querySelector(".item .hit").click();
  });
  await wait(700);
  await page.evaluate(() => window.__video.step());
  await wait(700);
  await page.evaluate(() => document.activeElement.blur());
  await neutral(page);
}

async function app(theme) {
  const page = await open("index.html?video&uptodate", theme, { width: 1320, deviceScaleFactor: 2 });
  await showcase(page);
  await page.screenshot({ path: join(here, `../site/assets/app-${theme}.png`) }); // the site rounds its own
  // The window's corners, drawn the way the app draws them on Linux.
  await page.evaluate(() => { document.documentElement.dataset.corners = "own"; });
  await page.screenshot({ path: join(assets, `app-${theme}.png`), omitBackground: true });
  if (theme === "dark") {
    await page.evaluate(() => document.getElementById("btn-palette").click());
    await wait(700);
    await page.screenshot({ path: join(assets, "palette.png"), omitBackground: true });
  }
  await page.close();
}

async function card(name, query, theme, prepare) {
  const page = await open(`download.html?video&${query}`, theme, { width: 432, height: 780, deviceScaleFactor: 2.5 });
  await prepare(page);
  await wait(900);
  await page.evaluate(() => document.activeElement.blur());
  await page.mouse.move(2, 2);
  await neutral(page);
  await wait(200);
  // The card and the 16px its shadow needs.
  const clip = await page.evaluate(() => { const r = document.getElementById("root").getBoundingClientRect(); return { x: 0, y: r.top - 16, width: innerWidth, height: r.height + 32 }; });
  await page.screenshot({ path: join(assets, `${name}.png`), clip, omitBackground: true });
  await page.close();
}
const steps = (n) => (page) => page.evaluate(async (n) => { for (let i = 0; i < n; i++) { window.__video.step(); await new Promise((r) => setTimeout(r, 0)); } }, n);
// The film's download, start to finish: 5.9 GB in 3 min 31 s.
const finish = (page) => page.evaluate(async () => {
  let now = Date.now();
  Date.now = () => now;
  document.getElementById("c-start").click();
  await new Promise((r) => setTimeout(r, 300));
  const { id } = window.__video.last(), size = 5.9 * 1024 ** 3, ticks = 110;
  for (let i = 1; i <= ticks; i++) { window.__video.set(id, { status: "downloading", size, downloaded: (size * i) / (ticks + 1), speed: size / 211 }); now += i === 1 ? 0 : 211900 / ticks; }
  now += 211900 / ticks;
  window.__video.set(id, { status: "completed", size, downloaded: size, speed: 0, completedAt: now });
});

/** Plays the film to `from`, then keeps `from`-`to`, sped up, as a GIF. */
async function gif(name, from, to, { fps, pace, width, hold }) {
  const page = await browser.newPage(), frames = join(here, "out", `gif-${name}`);
  rmSync(frames, { recursive: true, force: true });
  mkdirSync(frames, { recursive: true });
  await page.setViewport({ width: 1920, height: 1080 });
  await page.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "light" }]);
  await page.goto(`${origin}/video/launch.html`, { waitUntil: "networkidle0" });
  await page.evaluate(() => window.ready);
  const step = pace / fps;
  await page.evaluate((t) => window.seek(t), from - step);
  for (let n = 0, t = from; t <= to; t = from + ++n * step) {
    await page.evaluate((t) => window.seek(t), t);
    await page.screenshot({ path: join(frames, `${String(n).padStart(4, "0")}.png`) });
  }
  await page.close();
  const filter = `tpad=stop_mode=clone:stop_duration=${hold},scale=${width}:-2:flags=lanczos,split[a][b];[a]palettegen=max_colors=256:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`;
  const r = spawnSync(FFMPEG, ["-y", "-loglevel", "error", "-framerate", String(fps), "-i", join(frames, "%04d.png"), "-filter_complex", filter, "-loop", "0", join(assets, `${name}.gif`)], { stdio: "inherit" });
  if (r.status !== 0) throw new Error(`ffmpeg failed for ${name}.gif`);
  rmSync(frames, { recursive: true, force: true });
}

if (wants("app")) { await app("dark"); await app("light"); }
if (wants("cards")) {
  await card("window-new", "confirm=1", "dark", (p) => p.click("[data-more=c-extra]"));
  const details = async (p) => { await steps(12)(p); await p.click("[data-a=details]"); };
  await card("window-progress", "id=1", "dark", details);
  await card("window-progress-light", "id=2", "light", steps(8));
  await card("window-complete", "confirm=1", "dark", finish);
}
if (wants("store")) {
  const store = join(here, "../docs/store/firefox");
  const page = await open("index.html?video&uptodate", "light", { width: 1280, height: 800 });
  await showcase(page);
  await page.screenshot({ path: join(store, "4-app.png") });
  await page.close();
  // Stills from the film: its left side, with the card and its caption.
  const film = await browser.newPage();
  await film.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1280 / 1728 });
  await film.emulateMediaFeatures([{ name: "prefers-color-scheme", value: "light" }]);
  await film.goto(`${origin}/video/launch.html`, { waitUntil: "networkidle0" });
  await film.evaluate(() => window.ready);
  for (const [t, name] of [[25.5, "1-download-window"], [40.75, "3-youtube"]]) {
    // Play up to the moment, so the card's own animations have finished.
    for (let at = t - 1.5; at <= t + 0.001; at += 0.05) {
      await film.evaluate((t) => window.seek(t), at);
      await wait(20);
    }
    await film.screenshot({ path: join(store, `${name}.png`), clip: { x: 0, y: 0, width: 1728, height: 1080 } });
  }
  await film.close();
}
if (wants("demo")) await gif("demo", 16.2, 29.85, { fps: 20, pace: 1.6, width: 900, hold: 2 });
if (wants("youtube")) await gif("youtube", 38.2, 44.85, { fps: 16, pace: 1.4, width: 820, hold: 1.6 });
await browser.close();
server.close();
