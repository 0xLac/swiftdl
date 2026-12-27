// The app's languages. Each one is a single file in locales/, named after its
// language code (id.json, pt-BR.json). The English text itself is the key, so
// a line that isn't translated yet simply shows in English. Adding a language
// means adding a file: nothing here or in Rust lists them. See
// docs/TRANSLATING.md.

import en from "./locales/en.json";
import { BACKEND } from "./backend-text";

/** One text, or one per plural form ("one", "few", "many", "other"…). */
type Entry = string | Partial<Record<Intl.LDMLPluralRule, string>>;
type Texts = Record<string, Entry>;
type Vars = Record<string, string | number>;

const files = import.meta.glob<Texts>("./locales/*.json", { import: "default" });
const names = import.meta.glob<string>("./locales/*.json", { import: "$name", eager: true });
const codeOf = (path: string) => /([^/]+)\.json$/.exec(path)![1];

/** Every language there is a file for, as [code, its own name for itself]. */
export const LANGUAGES: [string, string][] = Object.entries(names)
  .map(([path, name]): [string, string] => [codeOf(path), name])
  .sort((a, b) => (a[0] === "en" ? -1 : b[0] === "en" ? 1 : a[1].localeCompare(b[1])));

let code = "en", texts: Texts = en as Texts, plural = new Intl.PluralRules("en");

const pick = (e: Entry | undefined, n: string | number | undefined, rules: Intl.PluralRules): string | undefined =>
  typeof e === "object" ? e[rules.select(Number(n) || 0)] ?? e.other : e || undefined;

/** The text in the chosen language. `{name}` is filled in from `vars`, and `n`
 *  also picks the plural form. */
export function t(key: string, vars?: Vars): string {
  // "Close (Esc)" and "Checking…" need no translation of their own.
  const tail = /^(.+?)(…| \((?:Ctrl .+|Esc)\))$/.exec(key);
  if (tail && !(key in texts)) return t(tail[1], vars) + tail[2];
  const s = pick(texts[key], vars?.n, plural) ?? pick((en as Texts)[key], vars?.n, new Intl.PluralRules("en")) ?? key;
  return vars ? s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? isolate(vars[k]) : m)) : s;
}

// Status notes and errors come from Rust in English, since they are also
// written to the log and saved with the download. They are translated here.
const patterns = BACKEND.filter((k) => k.includes("{")).map((key) => {
  const vars: string[] = [];
  const re = key.split(/\{(\w+)\}/).map((s, i) => (i % 2 ? (vars.push(s), "(.+?)") : s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))).join("");
  return { key, vars, re: new RegExp(`^${re}$`, "s") };
});
/** Translates a message that came from Rust, keeping any part it doesn't know. */
export function tm(message: unknown): string {
  const s = String(message ?? "").replace(/^Error: /, "");
  if (code === "en" || !s) return s;
  if (s in texts) return t(s);
  for (const { key, vars, re } of patterns) {
    const m = re.exec(s);
    if (m) return t(key, Object.fromEntries(vars.map((v, i) => [v, /^\d+$/.test(m[i + 1]) ? m[i + 1] : tm(m[i + 1])])));
  }
  return s.includes(" · ") ? s.split(" · ").map(tm).join(" · ") : s;
}

/** For dates and times. Digits stay 0-9, to match sizes and speeds. */
export const locale = () => (code === "en" ? [] : `${code}-u-nu-latn`);

export async function setLanguage(next: string) {
  const load = LANGUAGES.some(([c]) => c === next) ? files[`./locales/${next}.json`] : null;
  code = load ? next : "en";
  texts = load ? await load() : (en as Texts);
  plural = new Intl.PluralRules(code);
  document.documentElement.lang = code;
  document.documentElement.dir = texts.$dir === "rtl" ? "rtl" : "ltr";
}
export const language = () => code;
export const rtl = () => document.documentElement.dir === "rtl";
/** Keeps a name or "5.2 MB/s" in its own order inside Arabic or Persian text. */
export const isolate = (s: string | number): string => (rtl() && typeof s === "string" && s ? `\u2068${s}\u2069` : String(s));

const SKIP = "code, kbd, pre, script, svg, [translate=no]";
const words = (n: Node) => n.nodeType === 3 && /\p{L}/u.test(n.nodeValue!);
const tidy = (s: string) => s.replace(/\s+/g, " ").trim();
/** Translates the text already in the page. A sentence broken up by tags is
 *  one text, with the tags numbered: "Type <0>chrome://extensions</0> in the
 *  address bar". */
export function translatePage(root: ParentNode = document) {
  if (code === "en") return;
  for (const el of root.querySelectorAll<HTMLElement>("body *")) {
    if (el.closest(SKIP)) continue;
    for (const a of ["title", "placeholder", "aria-label"]) { const v = el.getAttribute(a); if (v) el.setAttribute(a, t(v)); }
    const own = [...el.childNodes].filter(words);
    if (own.length === 1) {
      const s = own[0].nodeValue!;
      own[0].nodeValue = s.replace(s.trim(), () => t(tidy(s)));
    } else if (own.length > 1) {
      const kids = [...el.children];
      const key = tidy([...el.childNodes].map((n) => (n.nodeType === 3 ? n.nodeValue : n.nodeType === 1 ? (n.textContent!.trim() ? `<${kids.indexOf(n as Element)}>${n.textContent}</${kids.indexOf(n as Element)}>` : `<${kids.indexOf(n as Element)}/>`) : "")).join(""));
      if (t(key) === key) continue;
      el.replaceChildren(...t(key).split(/(<\d+\/>|<(?:\d+)>.*?<\/\d+>)/).map((part) => {
        const m = /^<(\d+)(?:\/>|>(.*?)<\/\d+>)$/.exec(part), kid = m && kids[Number(m[1])];
        if (!kid) return part;
        if (m[2] != null) kid.textContent = m[2];
        return kid;
      }));
    }
  }
}
