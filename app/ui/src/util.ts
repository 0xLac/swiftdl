// Shared by the main window and the download windows: icons, file
// categories and number formatting.

import { t, locale, isolate } from "./i18n";

const P: Record<string, string> = {
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>',
  compose: '<path d="M12 4H6.5A2.5 2.5 0 0 0 4 6.5v11A2.5 2.5 0 0 0 6.5 20h11a2.5 2.5 0 0 0 2.5-2.5V12"/><path d="M17.6 3.6a2 2 0 0 1 2.8 2.8L12.5 14.3 9 15l.7-3.5z"/>',
  pencil: '<path d="M17 3a2.83 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14"/>',
  pause: '<path d="M9 6v12M15 6v12"/>',
  play: '<path d="M8 5.5v13l10.5-6.5z"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5a13 13 0 0 1 0 17M12 3.5a13 13 0 0 0 0 17"/>',
  chevron: '<path d="m9.5 6 6 6-6 6"/>',
  chevDown: '<path d="m6 9.5 6 6 6-6"/>',
  chevUp: '<path d="m6 14.5 6-6 6 6"/>',
  x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  minimize: '<path d="M6 12h12"/>',
  folder: '<path d="M3.5 7.5A2 2 0 0 1 5.5 5.5H9l2 2h7.5a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/>',
  open: '<path d="M14 4.5h5.5V10M19.5 4.5 11 13M18 14v4a1.5 1.5 0 0 1-1.5 1.5h-10A1.5 1.5 0 0 1 5 18V8a1.5 1.5 0 0 1 1.5-1.5h4"/>',
  copy: '<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  retry: '<path d="M4.5 12a7.5 7.5 0 0 1 13.2-4.8L19.5 9M19.5 4.5V9H15M19.5 12a7.5 7.5 0 0 1-13.2 4.8L4.5 15M4.5 19.5V15H9"/>',
  trash: '<path d="M4.5 7h15M10 11v6M14 11v6M6.5 7l.8 11.2A2 2 0 0 0 9.3 20h5.4a2 2 0 0 0 2-1.8L17.5 7M9.5 7V5a1 1 0 0 1 1-1h3a1 1 0 0 1 1 1v2"/>',
  more: '<circle cx="6" cy="12" r="1.1"/><circle cx="12" cy="12" r="1.1"/><circle cx="18" cy="12" r="1.1"/>',
  gauge: '<path d="m12 14 3.5-3.5"/><path d="M4 18a8.5 8.5 0 1 1 16 0"/>',
  sliders: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8h.01"/>',
  clipboard: '<rect x="6" y="4.5" width="12" height="16" rx="2"/><path d="M9.5 4.5h5v2.5h-5z"/>',
  check: '<path d="m5.5 12.5 4 4 9-9"/>',
  inbox: '<path d="M4 13.5 6.5 6h11l2.5 7.5V18a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18z"/><path d="M4 13.5h4.5l1 2h5l1-2H20"/>',
  arrowDown: '<path d="M12 5v14M6.5 13.5 12 19l5.5-5.5"/>',
  doneCircle: '<circle cx="12" cy="12" r="8.5"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  alert: '<circle cx="12" cy="12" r="8.5"/><path d="M12 8v5M12 16h.01"/>',
  bolt: '<path d="M13 3.5 5.5 13.5H11l-1 7 7.5-10H12z"/>',
  hash: '<path d="M5 9h14M5 15h14M10 4 8 20M16 4l-2 16"/>',
  keyboard: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="M7 10h.01M11 10h.01M15 10h.01M7 14h10"/>',
  video: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M7.5 4.5v15M16.5 4.5v15M3.5 9.5h4M3.5 14.5h4M16.5 9.5h4M16.5 14.5h4"/>',
  music: '<path d="M9 17.5V6.3l10-1.8v11"/><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="16.5" cy="15.5" r="2.5"/>',
  app: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><path d="M3.5 9h17"/><path d="M6.6 6.8h.01M9 6.8h.01" stroke-width="2.2"/>',
  archive: '<path d="M12 3.3 20 7.4v9.2l-8 4.1-8-4.1V7.4z"/><path d="m4 7.4 8 4.1 8-4.1M12 11.5v9.2M8 5.3l8 4.1"/>',
  doc: '<path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8z"/><path d="M14 3.5V8h4.5M9 12.5h6M9 16h6"/>',
  image: '<rect x="3.5" y="4.5" width="17" height="15" rx="2.5"/><circle cx="9" cy="10" r="1.7"/><path d="m20.5 15.5-4.5-4.5-9.5 8.5"/>',
  sun: '<circle cx="12" cy="12" r="3.8"/><path d="M12 3.5v2M12 18.5v2M3.5 12h2M18.5 12h2M6 6l1.4 1.4M16.6 16.6 18 18M18 6l-1.4 1.4M7.4 16.6 6 18"/>',
  textSize: '<path d="M3 18.5 8.2 5.5l5.2 13M4.8 14h6.8M14.5 18.5l3.2-8 3.3 8M15.7 15.7h4"/>',
  power: '<path d="M12 4v7.5M7.2 6.8a7.5 7.5 0 1 0 9.6 0"/>',
  bell: '<path d="M6.5 10a5.5 5.5 0 0 1 11 0c0 5 2 6.5 2 6.5h-15s2-1.5 2-6.5M10.2 19.5a2 2 0 0 0 3.6 0"/>',
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  calendar: '<rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/>',
  subtitles: '<rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M7 11.5h4M14 11.5h3M7 15h2M12 15h5"/>',
  scissors: '<circle cx="6.5" cy="7" r="2.5"/><circle cx="6.5" cy="17" r="2.5"/><path d="M8.6 8.4 19.5 16M8.6 15.6 19.5 8"/>',
  share: '<path d="M12 15V4.5M8 8.5l4-4 4 4M5 13v4.5A2 2 0 0 0 7 19.5h10a2 2 0 0 0 2-2V13"/>',
  list: '<path d="M8.5 7H20M8.5 12H20M8.5 17H20M4.5 7h.01M4.5 12h.01M4.5 17h.01"/>',
  shield: '<path d="M12 3.5 5 6v5.5c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z"/>',
  pin: '<path d="M12 20.5s6.5-5.6 6.5-10.5a6.5 6.5 0 0 0-13 0c0 4.900 6.500 10.500 6.500 10.500z"/><circle cx="12" cy="10" r="2.3"/>',
  key: '<circle cx="8" cy="15.500" r="4"/><path d="m11 12.500 8-8M16 7.500l2.500 2.500"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2.500"/><path d="M11 18h2"/>',
  sparkle: '<path d="M11 4.500c.8 4.700 2.300 6.200 7 7-4.700.8-6.200 2.300-7 7-.8-4.700-2.300-6.200-7-7 4.700-.8 6.200-2.300 7-7zM18.500 16v4M16.500 18h4"/>',
  code: '<path d="m8.500 7-5 5 5 5M15.500 7l5 5-5 5"/>',
  wifi: '<path d="M3.500 9.500a12.500 12.500 0 0 1 17 0M6.500 13a8 8 0 0 1 11 0M9.500 16.300a3.700 3.700 0 0 1 5 0M12 19.500h.01"/>',
  file: '<path d="M14 3.5H7.5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h9a2 2 0 0 0 2-2V8z"/><path d="M14 3.5V8h4.5"/>',
};
export type IconName = keyof typeof P | string;
export const icon = (n: IconName): string =>
  `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${P[n] || P.file}</svg>`;

export interface Cat { color: string; icon: string }
export const CATS: Record<string, Cat> = {
  Video: { color: "#8b5cf6", icon: "video" },
  Music: { color: "#ec4899", icon: "music" },
  Programs: { color: "#3b82f6", icon: "app" },
  Compressed: { color: "#f59e0b", icon: "archive" },
  Documents: { color: "#10b981", icon: "doc" },
  Images: { color: "#f97316", icon: "image" },
  Other: { color: "#8b8f98", icon: "file" },
};
export const catInfo = (name: string | null | undefined): Cat => CATS[name ?? ""] || CATS.Other;

/** A file type's category: its extensions, and the folder "Sort by file type"
 *  saves it in (a name inside the download folder, or a full path). */
export interface Category { name: string; folder: string; extensions: string[] }
const BUILT_IN: [string, string][] = [
  ["Video", "mp4 mkv avi mov webm flv wmv m4v mpg mpeg 3gp ts"],
  ["Music", "mp3 wav flac aac ogg m4a opus wma"],
  ["Programs", "exe msi dmg pkg deb rpm apk appimage msix bat jar"],
  ["Compressed", "zip rar 7z tar gz tgz xz bz2 zst iso img"],
  ["Documents", "pdf doc docx xls xlsx ppt pptx odt txt rtf epub csv md"],
  ["Images", "jpg jpeg png gif webp svg bmp heic avif"],
];
/** The categories SwiftDL starts with (matches the backend). */
export const defaultCategories = (): Category[] => BUILT_IN.map(([name, e]) => ({ name, folder: name, extensions: e.split(" ") }));
const DEFAULTS = defaultCategories();

/** The category a file name falls in, by extension. */
export function catOf(name: string | null | undefined, cats: Category[] = DEFAULTS): string {
  const e = (/\.([a-z0-9]{1,10})$/i.exec(name || "") || [])[1]?.toLowerCase() || "";
  return (e && cats.find((c) => c.extensions.includes(e))?.name) || "Other";
}

/** `dir` plus a subfolder, with the separator the folder already uses. A
 *  backslash on Linux made a folder literally named "Downloads\Video" (#26). */
export const inFolder = (dir: string, sub: string) => `${dir}${dir.includes("\\") && !dir.includes("/") ? "\\" : "/"}${sub}`;
/** A full path: /home/..., C:\..., or \\server\share. */
export const isAbsolute = (p: string) => /^([a-z]:[\\/]|[\\/])/i.test(p);

/** Where a file of this category is saved by default (matches the backend). */
export function catDir(s: { downloadDir: string; sortIntoCategories: boolean; categories?: Category[] }, cat: string): string {
  const folder = (s.categories || DEFAULTS).find((c) => c.name === cat)?.folder.trim() || "";
  if (!s.sortIntoCategories || !folder) return s.downloadDir;
  return isAbsolute(folder) ? folder : inFolder(s.downloadDir, folder);
}

const UNITS = ["B", "KB", "MB", "GB", "TB"];
/** A byte count as [number, unit]. */
export function parts(n: number | null | undefined): [string, string] {
  if (n == null || !isFinite(n)) return ["—", ""];
  let i = 0;
  while (n >= 1024 && i < UNITS.length - 1) { n /= 1024; i++; }
  return [i === 0 ? String(Math.round(n)) : n < 10 ? n.toFixed(2) : n < 100 ? n.toFixed(1) : String(Math.round(n)), UNITS[i]];
}
export const bytes = (n: number | null | undefined): string => (n == null ? "—" : isolate(parts(n).join(" ")));
export const speed = (b: number): string => (b > 0 ? isolate(`${parts(b).join(" ")}/s`) : "—");
export function dur(sec: number): string {
  if (!isFinite(sec) || sec <= 0) return "—";
  sec = Math.ceil(sec);
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? t("{h}h {m}m", { h, m }) : m ? t("{m}m {s}s", { m, s }) : t("{s}s", { s });
}
/** A short, relative time: "Just now", "5m ago", "3:42 PM", "Yesterday", "Nov 1". */
export function when(ms: number | null | undefined): string {
  if (!ms) return "";
  const d = new Date(ms), now = new Date();
  const mins = Math.round((now.getTime() - d.getTime()) / 60000);
  if (mins < 1) return t("Just now");
  if (mins < 60) return t("{m}m ago", { m: mins });
  if (d.toDateString() === now.toDateString()) return d.toLocaleTimeString(locale(), { hour: "numeric", minute: "2-digit" });
  const y = new Date(now); y.setDate(now.getDate() - 1);
  if (d.toDateString() === y.toDateString()) return t("Yesterday");
  return d.toLocaleDateString(locale(), { month: "short", day: "numeric" });
}
const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
export const esc = (s: unknown): string => String(s ?? "").replace(/[&<>"']/g, (c) => ESC[c]);
export const host = (url: string): string => { try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return ""; } };

const extOf = (name: string) => (/\.([a-z0-9]{1,5})$/i.exec(name) || [])[1]?.toUpperCase() || "";

/** A document icon, like Finder's: a page with a folded corner, the kind's
 *  symbol in the middle and the extension along the bottom. */
export function fileIcon(name: string, category?: string, size = 36): string {
  const c = catInfo(category || catOf(name));
  const e = extOf(name).slice(0, 4);
  return `<span class="ficon" style="--s:${size}px">
    <svg class="page" viewBox="0 0 32 40" aria-hidden="true"><path d="M3 1.5h18.5L30.5 10.5V37a1.5 1.5 0 0 1-1.5 1.5H3A1.5 1.5 0 0 1 1.5 37V3A1.5 1.5 0 0 1 3 1.5z"/><path class="fold" d="M21.5 1.5v7.5a1.5 1.5 0 0 0 1.5 1.5h7.5"/></svg>
    <span class="glyph">${icon(c.icon)}</span>${e ? `<span class="ext">${e}</span>` : ""}</span>`;
}

/** How much of each equal part of the file is in, from 0 to 1. Exact when the
 *  engine says which bytes are left; otherwise it fills from the left. */
export function slots(it: { size: number | null; downloaded: number; remaining?: [number, number][] }, n: number): number[] {
  const { size, downloaded } = it, each = (f: (k: number) => number) => Array.from({ length: n }, (_, k) => Math.max(0, Math.min(1, f(k))));
  if (!size) return each(() => 0);
  if (!downloaded || !it.remaining?.length) return each((k) => (downloaded / size) * n - k);
  const w = size / n;
  return each((k) => 1 - it.remaining!.reduce((left, [a, b]) => left + Math.max(0, Math.min(b, (k + 1) * w) - Math.max(a, k * w)), 0) / w);
}
/** Draws them: one bar in parts, each filling on its own. */
export function bars(el: HTMLElement, parts: number[]) {
  if (el.childElementCount !== parts.length) el.innerHTML = "<i></i>".repeat(parts.length);
  parts.forEach((p, n) => (el.children[n] as HTMLElement).style.setProperty("--p", p.toFixed(4)));
}
/** How many parts a download's bar is split into: one per connection it may use. */
export const partCount = (it: { remaining?: [number, number][]; resumable: boolean; format: string | null; torrentFiles: number[] | null }, connections = 8): number =>
  it.remaining?.length || (it.resumable && !it.format && !it.torrentFiles) ? Math.max(1, Math.min(16, connections)) : 1;

/** How much of a download is here, in percent. */
export const pct = (it: { size: number | null; downloaded: number; status: string }): number => (it.size ? Math.min(100, (it.downloaded / it.size) * 100) : it.status === "completed" ? 100 : 0);
/** Rounded down, so it never says 100% before the file is whole. */
export const share = (it: Parameters<typeof pct>[0]): string => new Intl.NumberFormat(locale(), { style: "percent" }).format(Math.floor(pct(it)) / 100);
/** The ring around a started download's icon: how far along it is. */
export const RING = `<span class="ring" aria-hidden="true"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="16.75"/><circle cx="18" cy="18" r="16.75" pathLength="100"/></svg></span>`;
