// The app's languages, checked and kept in step. One file per language in
// app/ui/src/locales holds every text: the window's, the tray's, the phone
// page's, the browser extension's and the Windows installer's.
//
//   node tools/languages.mjs          write what is made from those files: en.json
//                                     (the list of texts), the extension's
//                                     _locales and the installer's languages.nsh
//   node tools/languages.mjs check    change nothing; fail if a file is wrong or
//                                     out of step (CI runs this)
//   node tools/languages.mjs missing id    list what a language still lacks
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const at = (...p) => join(ROOT, ...p);
const read = (...p) => readFileSync(at(...p), "utf8").replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
const ts = createRequire(at("app/package.json"))("typescript");
const mode = process.argv[2] || "write", problems = [];
const tidy = (s) => s.replace(/\s+/g, " ").trim();

// ---------- every text the app uses ----------
const used = new Set();
// "Close (Esc)" and "Checking…" use "Close" and "Checking", as t() does.
const use = (s) => { s = s.replace(/(…| \((?:Ctrl .+|Esc)\))$/, ""); if (/\p{L}/u.test(s)) used.add(s); };

/** t("…") in TypeScript and in the phone page's script. */
function fromScript(name, code) {
  const visit = (n) => {
    if (ts.isCallExpression(n) && ts.isIdentifier(n.expression) && n.expression.text === "t" && n.arguments.length) texts(n.arguments[0]);
    ts.forEachChild(n, visit);
  };
  const texts = (a) => {
    if (ts.isStringLiteralLike(a)) use(a.text);
    else if (ts.isConditionalExpression(a)) { texts(a.whenTrue); texts(a.whenFalse); }
    else if (ts.isBinaryExpression(a)) texts(a.right);
  };
  visit(ts.createSourceFile(name, code, ts.ScriptTarget.ES2022, true, name.endsWith(".js") ? ts.ScriptKind.JS : ts.ScriptKind.TS));
}

/** The text in a page, split the way translatePage() in i18n.ts splits it. */
const VOID = new Set(["meta", "img", "input", "br", "hr", "link", "path", "rect", "circle"]);
const decode = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
function fromPage(html) {
  html = html.slice(html.indexOf("<body"), html.indexOf("</body>") + 7).replace(/<!--[\s\S]*?-->/g, "").replace(/<script[\s\S]*?<\/script>/g, "");
  const root = { kids: [], attrs: "", tag: "" }, open = [root];
  for (const [, close, tag, attrs, text] of html.matchAll(/<(\/?)([a-z][a-z0-9]*)((?:"[^"]*"|[^">])*)>|([^<]+)/gi)) {
    const top = open.at(-1);
    if (text != null) top.kids.push(decode(text));
    else if (close) open.pop();
    else { const el = { tag, attrs, kids: [] }; top.kids.push(el); if (!VOID.has(tag) && !attrs.endsWith("/")) open.push(el); }
  }
  const all = (n) => (typeof n === "string" ? n : n.kids.map(all).join(""));
  const walk = (el) => {
    if (["code", "kbd", "pre", "svg"].includes(el.tag) || /translate="?no/.test(el.attrs)) return;
    for (const [, v] of el.attrs.matchAll(/(?:^|\s)(?:title|placeholder|aria-label)="([^"]*)"/g)) use(decode(v));
    const own = el.kids.filter((k) => typeof k === "string" && /\p{L}/u.test(k)), kids = el.kids.filter((k) => typeof k !== "string");
    if (own.length === 1) use(tidy(own[0]));
    else if (own.length > 1) use(tidy(el.kids.map((k) => { if (typeof k === "string") return k; const i = kids.indexOf(k), s = all(k); return s.trim() ? `<${i}>${s}</${i}>` : `<${i}/>`; }).join("")));
    if (own.length < 2) kids.forEach(walk);
  };
  root.kids.filter((k) => typeof k !== "string").forEach(walk);
}

for (const f of ["main.ts", "download.ts", "update.ts", "util.ts", "select.ts"]) fromScript(f, read("app/ui/src", f));
fromPage(read("app/ui/index.html"));
for (const m of read("app/ui/src/util.ts").matchAll(/^ {2}(\w+): \{ color:/gm)) use(m[1]); // category names
const backend = [...read("app/ui/src/backend-text.ts").replace(/\/\/.*/g, "").split("BACKEND = [")[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => JSON.parse(`"${m[1]}"`));
backend.forEach(use);
const rust = readdirSync(at("app/src-tauri/src")).filter((f) => f.endsWith(".rs")).map((f) => read("app/src-tauri/src", f)).join("\n");
for (const m of rust.split("fn tr(")[0].concat(rust.split("fn tr(")[1] || "").matchAll(/\btr\("((?:[^"\\]|\\.)*)"\)/g)) use(JSON.parse(`"${m[1]}"`));
const phone = read("app/src-tauri/src/remote.html");
fromScript("remote.js", /<script>([\s\S]*)<\/script>/.exec(phone)[1]);
for (const [, attrs, text] of phone.split("<script>")[0].matchAll(/<\w+([^>]*\sdata-t(?:\s[^>]*)?)>([^<]*)/g)) use(decode(/placeholder="([^"]*)"/.exec(attrs)?.[1] || text));
// The extension's and the installer's texts are listed by name in English.
const extension = JSON.parse(read("extension/_locales/en/messages.json")), installer = JSON.parse(read("app/src-tauri/windows/texts.json"));
Object.values(extension).forEach((m) => use(m.message));
Object.values(installer).forEach(use);

// A backend text that Rust no longer says is dead weight for translators.
const engine = readdirSync(at("crates/engine/src")).map((f) => read("crates/engine/src", f)).join("\n");
for (const s of backend) for (const part of s.split(/\{\w+\}/)) if (part.trim().length > 3 && !(rust + engine).includes(part.trim())) problems.push(`backend-text.ts: Rust doesn't say “${part.trim()}”`);

// ---------- the language files ----------
const DIR = at("app/ui/src/locales");
const load = (code) => { try { return JSON.parse(readFileSync(join(DIR, `${code}.json`), "utf8")); } catch (e) { problems.push(`${code}.json: ${e.message}`); return {}; } };
const put = (path, text) => {
  const now = existsSync(path) ? readFileSync(path, "utf8").replace(/\r\n/g, "\n") : null;
  if (now === text) return;
  if (mode === "check") return void problems.push(`${path.slice(ROOT.length + 1)} is out of step: run node tools/languages.mjs`);
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, text);
  console.log("wrote", path.slice(ROOT.length + 1));
};
const old = existsSync(join(DIR, "en.json")) ? load("en") : {};
const en = { $name: "English" };
for (const k of [...used].sort((a, b) => a.localeCompare(b, "en"))) en[k] = old[k] ?? k;
put(join(DIR, "en.json"), JSON.stringify(en, null, 2) + "\n");

const codes = readdirSync(DIR).filter((f) => f.endsWith(".json")).map((f) => f.slice(0, -5)).sort();
const langs = Object.fromEntries(codes.map((c) => [c, c === "en" ? en : load(c)]));
const marks = (s) => (s.match(/\{\w+\}|<\/?\d+\/?>/g) || []).sort().join(" ");
for (const [code, texts] of Object.entries(langs)) {
  const bad = (k, why) => problems.push(`${code}.json: “${k}” ${why}`);
  if (!texts.$name) problems.push(`${code}.json: "$name" (the language's own name) is missing`);
  // The forms its everyday numbers take ("1,000,000 de" in Spanish falls back to "other").
  const rules = new Intl.PluralRules(code), forms = [...new Set(Array.from({ length: 201 }, (_, n) => rules.select(n)))];
  for (const [k, v] of Object.entries(texts)) {
    if (k.startsWith("$")) continue;
    if (!used.has(k)) { bad(k, "isn't used any more"); continue; }
    if (typeof v === "object") for (const f of forms) if (!v[f]) bad(k, `needs the plural form "${f}"`);
    if (typeof en[k] === "object" && typeof v !== "object" && forms.length > 1) bad(k, `needs plural forms: ${forms.join(", ")}`);
    for (const [form, s] of Object.entries(typeof v === "object" ? v : { "": v })) {
      if (typeof s !== "string" || !s.trim()) bad(k, "is empty");
      // One and two may leave the number out ("one file").
      else if (marks(s) !== marks(k) && !(["zero", "one", "two"].includes(form) && marks(s + "{n}") === marks(k))) bad(k, `must keep ${marks(k) || "no {…}"}, but has ${marks(s) || "none"}`);
      // These go into the page as they are.
      else if (/["<>&]/.test(s.replace(/<\/?\d+\/?>/g, "")) && !/["<>&]/.test(k.replace(/<\/?\d+\/?>/g, ""))) bad(k, 'can\'t contain " < > or &');
    }
  }
  if (code !== "en") {
    const lacks = [...used].filter((k) => !(k in texts));
    console.log(`${code.padEnd(6)} ${texts.$name}: ${Math.round((1 - lacks.length / used.size) * 100)}%`);
    if (mode === "missing" && process.argv[3] === code) console.log(JSON.stringify(Object.fromEntries(lacks.map((k) => [k, en[k]])), null, 2));
  }
}

const lookup = (texts, s) => { const dots = s.endsWith("…"), v = texts[dots ? s.slice(0, -1) : s]; return v && v + (dots ? "…" : ""); };

// ---------- the browser extension ----------
const chromeCode = (c) => c.replace("-", "_");
for (const [code, texts] of Object.entries(langs)) {
  if (code === "en") continue;
  const out = {};
  for (const [id, m] of Object.entries(extension)) { const s = lookup(texts, m.message); if (s) out[id] = { message: s }; }
  put(at("extension/_locales", chromeCode(code), "messages.json"), JSON.stringify(out, null, 2) + "\n");
}

// ---------- the Windows installer ----------
const nsis = (s) => s.replace(/\$/g, "$$$$").replace(/"/g, '$\\"').replace(/\n/g, "$\\r$\\n");
const order = ["en", ...codes.filter((c) => c !== "en").sort((a, b) => langs[a].$name.localeCompare(langs[b].$name))];
const nsh = [
  "; Made by tools/languages.mjs from app/ui/src/locales. Don't edit it here.",
  ...Object.keys(installer).map((id) => `Var T_${id}`), "",
  "!macro LANGUAGE_LIST ADD", ...order.map((c) => `  !insertmacro \${ADD} "${c}" "${nsis(langs[c].$name)}"`), "!macroend", "",
  "; Loads the texts of the language in $Lang.", "Function LoadTexts",
  ...order.flatMap((c, i) => [`  \${${i ? "ElseIf" : "If"}} $Lang == "${c}"`, `    StrCpy $Rtl ${langs[c].$dir === "rtl" ? 1 : 0}`, ...Object.entries(installer).map(([id, s]) => { return `    StrCpy $T_${id} "${nsis(lookup(langs[c], s) || s)}"`; })]),
  "  ${EndIf}", "FunctionEnd", "",
].join("\n");
put(at("app/src-tauri/windows/languages.nsh"), "\uFEFF" + nsh);

console.log(`${used.size} texts, ${codes.length} languages`);
if (problems.length) { console.error("\n" + problems.slice(0, 60).join("\n") + (problems.length > 60 ? `\n…and ${problems.length - 60} more` : "")); process.exit(1); }
