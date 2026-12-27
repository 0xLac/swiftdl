// Imported first by both windows: picks the language and translates the page
// before anything else runs, so nothing is ever shown in the wrong one.
import { invoke, listen } from "./api";
import { language, setLanguage, translatePage } from "./i18n";

const current = () => invoke("language").catch((): string => "en");
await setLanguage(await current());
translatePage();
document.documentElement.classList.add("ready");
// Chosen in Settings: open windows start again in the new language.
listen("settings", async () => { if ((await current()) !== language()) location.reload(); });
