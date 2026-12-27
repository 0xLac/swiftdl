# Translating SwiftDL

Each language is one file: `app/ui/src/locales/<code>.json`. The window, the
tray, notifications, the phone page, the browser extension and the Windows
installer all read it. You only need a text editor and
[Node.js](https://nodejs.org/) 22 or newer.

## Fix or finish a language

1. Open its file and change the text on the right. The English on the left is
   the key: leave it as it is.
2. Run `npm ci` in `app` once, then `node tools/languages.mjs`. It updates the
   files made from yours and says if something is wrong.
3. Open a pull request.

`node tools/languages.mjs missing de` lists what German still lacks. A text
that isn't translated shows in English, so a language doesn't have to be
complete to be useful.

## Add a language

1. Copy `en.json` to `<code>.json`, for example `it.json` or `pt-PT.json`.
2. Set `$name` to the language's own name ("Italiano"). If it reads right to
   left, add `"$dir": "rtl"`.
3. Translate, then run `node tools/languages.mjs`.

It appears in Settings and in the installer by itself.

## Rules for the texts

- Keep `{name}`, `{n}` and the like exactly. You can move them.
- Counts can have several forms. Use the ones your language needs, named as in
  [the Unicode plural rules](https://www.unicode.org/cldr/charts/latest/supplemental/language_plural_rules.html):

  ```json
  "{n} files": { "one": "{n} файл", "few": "{n} файла", "many": "{n} файлов" }
  ```

- Keep SwiftDL, YouTube, SHA-256, MB/s and other names as they are.
- Short and plain beats literal. Buttons have little room.

## See it

```bash
cd app && npm run dev
```

Open <http://localhost:5179/?lang=de>, and
<http://localhost:5179/download.html?confirm=1&lang=de> for the card that opens from the
browser.

## For developers: adding a text

Write it in English inside `t("…")` and run `node tools/languages.mjs`, which
adds it to `en.json`. Notes and errors that come from Rust are listed in
`app/ui/src/backend-text.ts`. CI runs `node tools/languages.mjs check`.
