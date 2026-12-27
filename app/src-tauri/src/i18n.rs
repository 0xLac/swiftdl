//! The language of what Rust draws itself: the tray, notifications and window
//! titles. It reads the same files as the window (ui/src/locales), which
//! build.rs embeds, so a new language is one new file. The English text is
//! the key; a text without a translation shows in English.
//!
//! Notes and errors stay in English here, for the log, and the window
//! translates them (ui/src/backend-text.ts).

use serde_json::{Map, Value};
use std::sync::RwLock;

include!(concat!(env!("OUT_DIR"), "/locales.rs")); // LOCALES: &[(code, json)]

static CURRENT: RwLock<Option<(&str, Map<String, Value>)>> = RwLock::new(None);

/// The file that fits a language tag from the computer, such as "pt-PT",
/// "zh-Hant-HK" or "id_ID.UTF-8".
fn best_match(tag: &str) -> Option<&'static str> {
    let tag = tag.split(['.', '@']).next().unwrap_or("").replace('_', "-").to_lowercase();
    let parts: Vec<&str> = tag.split('-').collect();
    let lang = match parts[0] {
        "in" => "id", // the old code for Indonesian
        "zh" if parts.iter().any(|p| matches!(*p, "hant" | "tw" | "hk" | "mo")) => "zh-tw",
        "zh" => "zh-cn",
        l => l,
    };
    let codes = || LOCALES.iter().map(|(code, _)| *code);
    codes()
        .find(|c| c.eq_ignore_ascii_case(&tag))
        .or_else(|| codes().find(|c| c.eq_ignore_ascii_case(lang)))
        .or_else(|| codes().find(|c| c.split('-').next() == Some(lang)))
}

/// Sets the language: a code from the settings, or "auto" for the computer's.
pub fn set(choice: &str) {
    let code = LOCALES
        .iter()
        .map(|(code, _)| *code)
        .find(|c| *c == choice)
        // The first of the computer's languages there is a file for.
        .or_else(|| sys_locale::get_locales().find_map(|l| best_match(&l)))
        .unwrap_or("en");
    let texts = LOCALES.iter().find(|(c, _)| *c == code).and_then(|(_, json)| serde_json::from_str(json).ok()).unwrap_or_default();
    *CURRENT.write().unwrap() = Some((code, texts));
}

/// The code of the language in use.
pub fn current() -> &'static str {
    CURRENT.read().unwrap().as_ref().map_or("en", |(code, _)| code)
}

/// A text in the language in use.
pub fn tr(text: &str) -> String {
    CURRENT.read().unwrap().as_ref().and_then(|(_, t)| t.get(text)?.as_str().map(String::from)).unwrap_or_else(|| text.to_string())
}

/// The language picked in the Windows installer, handed over once: running
/// the installer again can change it, and Settings can afterwards.
pub fn from_installer() -> Option<&'static str> {
    #[cfg(windows)]
    {
        let key = winreg::RegKey::predef(winreg::enums::HKEY_CURRENT_USER).open_subkey_with_flags(r"Software\SwiftDL", winreg::enums::KEY_READ | winreg::enums::KEY_WRITE).ok()?;
        let code: String = key.get_value("Language").ok()?;
        let _ = key.delete_value("Language");
        LOCALES.iter().map(|(c, _)| *c).find(|c| *c == code)
    }
    #[cfg(not(windows))]
    None
}

/// The phone page in the language in use: its texts go in as one object.
pub fn page(html: &str) -> String {
    let g = CURRENT.read().unwrap();
    let Some((code, texts)) = g.as_ref().filter(|(code, _)| *code != "en") else { return html.to_string() };
    let dir = if texts.get("$dir").and_then(Value::as_str) == Some("rtl") { "rtl" } else { "ltr" };
    // "<" can't end the script early once it is written as an escape.
    let json = serde_json::to_string(texts).unwrap_or_else(|_| "{}".into()).replace('<', "\\u003c");
    html.replacen("<html lang=\"en\">", &format!("<html lang=\"{code}\" dir=\"{dir}\">"), 1).replacen("/*texts*/{}", &json, 1)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn finds_the_closest_language() {
        for (tag, want) in [("en-GB", "en"), ("id_ID.UTF-8", "id"), ("in", "id"), ("pt-PT", "pt-BR"), ("es-419", "es"), ("zh-Hans-SG", "zh-CN"), ("zh-HK", "zh-TW"), ("zh-Hant", "zh-TW"), ("zh", "zh-CN")] {
            assert_eq!(best_match(tag), Some(want), "{tag}");
        }
        assert_eq!(best_match("tlh"), None);
        assert_eq!(best_match(""), None);
    }

    #[test]
    fn every_file_reads_and_the_phone_page_takes_it() {
        for (code, json) in LOCALES {
            let texts: Map<String, Value> = serde_json::from_str(json).unwrap_or_else(|e| panic!("{code}: {e}"));
            assert!(texts.get("$name").is_some_and(Value::is_string), "{code} has no $name");
        }
        let html = include_str!("remote.html");
        assert!(html.contains("<html lang=\"en\">") && html.contains("/*texts*/{}"));
    }
}
