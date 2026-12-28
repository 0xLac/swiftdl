//! Small per-download windows, like IDM's: "New download" when the browser
//! hands over a file, then live progress, then "Download complete".

use tauri::{AppHandle, Manager, Monitor, PhysicalPosition, PhysicalSize, WebviewUrl, WebviewWindow, WebviewWindowBuilder};

/// Frameless windows on Windows 11 get a 1px light border from the system,
/// which looks like a white frame in dark mode. Ask for no border and
/// rounded corners; the shadow stays.
pub fn polish(window: &WebviewWindow) {
    #[cfg(windows)]
    {
        use std::ffi::c_void;
        #[link(name = "dwmapi")]
        unsafe extern "system" {
            fn DwmSetWindowAttribute(hwnd: *mut c_void, attr: u32, value: *const c_void, size: u32) -> i32;
        }
        const DWMWA_WINDOW_CORNER_PREFERENCE: u32 = 33;
        const DWMWA_BORDER_COLOR: u32 = 34;
        const DWMWCP_ROUND: u32 = 2;
        const DWMWA_COLOR_NONE: u32 = 0xFFFF_FFFE;
        if let Ok(hwnd) = window.hwnd() {
            unsafe {
                DwmSetWindowAttribute(hwnd.0, DWMWA_WINDOW_CORNER_PREFERENCE, (&DWMWCP_ROUND as *const u32).cast(), 4);
                DwmSetWindowAttribute(hwnd.0, DWMWA_BORDER_COLOR, (&DWMWA_COLOR_NONE as *const u32).cast(), 4);
            }
        }
    }
    #[cfg(not(windows))]
    let _ = window;
}

/// The update reminder card's window label: one, singleton, unlike the
/// per-download cards.
pub const UPDATE_LABEL: &str = "upd";

/// Card width plus the transparent margin the page uses for its shadow.
const WINDOW_WIDTH: f64 = 400.0 + 2.0 * 16.0;
/// The height a card's window opens at; the page then fits it to the card.
const WINDOW_HEIGHT: f64 = 560.0;
/// Each card opened while others are still up sits this much further down and to the right.
const CASCADE: f64 = 28.0;

/// Where a card's window goes: the middle of `area` (x, y, width, height),
/// moved along for the `others` already there, never past its top left.
fn center(area: (i32, i32, u32, u32), size: (u32, u32), others: usize, scale: f64) -> (i32, i32) {
    let step = ((others % 6) as f64 * CASCADE * scale) as i32;
    let x = area.0 + (area.2 as i32 - size.0 as i32) / 2 + step;
    let y = area.1 + (area.3 as i32 - size.1 as i32) / 2 + step;
    (x.max(area.0), y.max(area.1))
}

/// The top of a window that becomes `height` tall with its top edge staying
/// put, so nothing already on screen moves. Where the screen (`limits`: its
/// top and bottom) has no room below, it moves up by what is missing.
fn grow_down(top: i32, old_height: u32, height: u32, limits: (i32, i32)) -> i32 {
    let bottom = top + old_height as i32;
    // A window dragged partly off the screen isn't pulled back in.
    top.min(limits.1.max(bottom) - height as i32).max(limits.0.min(top))
}

/// The left edge of a window that becomes `width` wide around its middle. One
/// near an edge of the screen (`limits`: its left and right) grows the other way.
fn resize_around_middle(top: i32, old_height: u32, height: u32, limits: (i32, i32)) -> i32 {
    let bottom = top + old_height as i32;
    let new_top = top + (old_height as i32 - height as i32) / 2;
    // A window dragged partly off the screen isn't pulled back in.
    new_top.min(limits.1.max(bottom) - height as i32).max(limits.0.min(top))
}

/// The bottom-right corner of `area` (x, y, width, height) for a window of
/// `size`: the update card's home, so it grows upwards from there. A window
/// larger than the area sits at its origin instead of leaving it.
fn bottom_right(area: (i32, i32, u32, u32), size: (u32, u32)) -> (i32, i32) {
    let x = area.0 + area.2 as i32 - size.0 as i32;
    let y = area.1 + area.3 as i32 - size.1 as i32;
    (x.max(area.0), y.max(area.1))
}

/// The top of a window that becomes `height` tall with its bottom edge
/// staying put. One near the top of the screen keeps that edge and grows
/// down instead; it is never pulled into the screen.
fn grow_up(top: i32, old_height: u32, height: u32, top_limit: i32) -> (i32, u32) {
    let bottom = top + old_height as i32;
    let new_top = bottom - height as i32;
    (new_top.max(top_limit.min(top)), height)
}

/// How many screen pixels one of the page's pixels takes. On Windows the page
/// knows best: "Text size" in the accessibility settings enlarges everything
/// in it on top of the screen's `scale`, and a window sized by the screen
/// alone would cut the card off (#95).
fn page_scale(scale: f64, ratio: f64) -> f64 {
    if cfg!(windows) && ratio.is_finite() && (0.5..=16.0).contains(&ratio) { ratio } else { scale }
}

/// The left edge of a window that becomes `width` wide around its middle,
/// within the screen (`limits`: its left and right). One that was already
/// partly off the screen isn't pulled back in.
fn widen_around_middle(left: i32, old_width: u32, width: u32, limits: (i32, i32)) -> i32 {
    if width == old_width {
        return left;
    }
    resize_around_middle(left, old_width, width, limits)
}

fn is_download_card(label: &str) -> bool {
    label.starts_with("dl-") || label.starts_with("new-")
}

fn is_update_card(label: &str) -> bool {
    label == UPDATE_LABEL
}

/// The screen the user is on: the one with the pointer.
fn current_monitor(app: &AppHandle) -> Option<Monitor> {
    app.cursor_position()
        .ok()
        .and_then(|p| app.monitor_from_point(p.x, p.y).ok().flatten())
        .or_else(|| app.primary_monitor().ok().flatten())
}

/// Makes a card's window `height` tall and as wide as a card, both in the
/// page's pixels, of which each is `ratio` screen pixels. Download cards grow
/// downwards, keeping their top edge; the update card sits in the bottom-right corner and
/// grows upwards from there, its bottom and right edges staying put.
/// Returns the height the screen has room for, in the page's pixels.
pub fn fit(w: &WebviewWindow, height: f64, ratio: f64) -> tauri::Result<f64> {
    if !is_download_card(w.label()) && !is_update_card(w.label()) {
        return Ok(f64::MAX);
    }
    let (scale, pos, size) = (w.scale_factor()?, w.outer_position()?, w.outer_size()?);
    let scale = page_scale(scale, ratio);
    let height = (height.clamp(120.0, 1200.0) * scale).round() as u32;
    let width = (WINDOW_WIDTH * scale).round() as u32;
    let (limits, sides) = w.current_monitor()?.map_or(((i32::MIN, i32::MAX), (i32::MIN, i32::MAX)), |m| {
        let area = m.work_area();
        (
            (area.position.y, area.position.y + area.size.height as i32),
            (area.position.x, area.position.x + area.size.width as i32),
        )
    });
    let (left, top, height) = if is_update_card(w.label()) {
        let (top, height) = grow_up(pos.y, size.height, height, limits.0);
        (pos.x + size.width as i32 - width as i32, top, height)
    } else {
        (widen_around_middle(pos.x, size.width, width, sides), grow_down(pos.y, size.height, height, limits), height)
    };
    // In one step on Windows, so the card is never seen jumping.
    #[cfg(windows)]
    {
        use std::ffi::c_void;
        #[link(name = "user32")]
        unsafe extern "system" {
            fn SetWindowPos(hwnd: *mut c_void, after: *mut c_void, x: i32, y: i32, w: i32, h: i32, flags: u32) -> i32;
        }
        const SWP_NOZORDER: u32 = 0x0004;
        const SWP_NOACTIVATE: u32 = 0x0010;
        let hwnd = w.hwnd()?;
        unsafe {
            SetWindowPos(hwnd.0, std::ptr::null_mut(), left, top, width as i32, height as i32, SWP_NOZORDER | SWP_NOACTIVATE);
        }
    }
    #[cfg(not(windows))]
    {
        w.set_size(PhysicalSize::new(width, height))?;
        w.set_position(PhysicalPosition::new(left, top))?;
    }
    Ok(f64::from(limits.1.saturating_sub(limits.0)) / scale)
}

/// Puts a window in front of whatever the user is doing, like IDM's dialogs.
/// Windows only lets a background app flash its taskbar button, but a
/// window that is briefly "always on top" still appears above everything;
/// it then drops back to a normal window, staying in front.
fn bring_to_front(w: &WebviewWindow) {
    let _ = w.unminimize();
    let _ = w.show();
    let _ = w.set_always_on_top(true);
    let _ = w.set_focus();
    // Linux desktops refuse to let a background app take focus, so also ask the
    // shell to point at the window (#24), and leave the "New download" dialog
    // on top: it is small, and waits for an answer.
    #[cfg(target_os = "linux")]
    {
        let _ = w.request_user_attention(Some(tauri::UserAttentionType::Critical));
        if w.label().starts_with("new-") {
            return;
        }
    }
    let w = w.clone();
    std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_millis(600));
        let _ = w.set_focus();
        let _ = w.set_always_on_top(false);
    });
}

/// Moves a new card's window to the middle of the user's screen. Where the system decides (Wayland), it stays put.
fn place(app: &AppHandle, w: &WebviewWindow) {
    let Some(m) = current_monitor(app) else {
        let _ = w.center();
        return;
    };
    let (area, scale) = (m.work_area(), m.scale_factor());
    let others = app.webview_windows().keys().filter(|l| is_download_card(l) && *l != w.label()).count();
    let size = ((WINDOW_WIDTH * scale).round() as u32, (WINDOW_HEIGHT * scale).round() as u32);
    let (x, y) = center((area.position.x, area.position.y, area.size.width, area.size.height), size, others, scale);
    let _ = w.set_position(PhysicalPosition::new(x, y));
    // Again on the new screen, whose scale may differ from the first one's.
    let _ = w.set_size(PhysicalSize::new(size.0, size.1));
}

/// Puts the update card in the bottom-right corner of the user's screen, at
/// its opening size. Where the system decides (Wayland), it stays put.
fn place_update(app: &AppHandle, w: &WebviewWindow) {
    let Some(m) = current_monitor(app) else {
        let _ = w.center();
        return;
    };
    let (area, scale) = (m.work_area(), m.scale_factor());
    let size = ((WINDOW_WIDTH * scale).round() as u32, (WINDOW_HEIGHT * scale).round() as u32);
    let (x, y) = bottom_right((area.position.x, area.position.y, area.size.width, area.size.height), size);
    let _ = w.set_position(PhysicalPosition::new(x, y));
    let _ = w.set_size(PhysicalSize::new(size.0, size.1));
}

/// Shows a window without taking keyboard focus: someone may be typing, and
/// the card must not steal their keys. It is briefly always on top so it is
/// seen above everything, then drops back to a normal window, staying in
/// front. On Linux also ask the shell to point at it (#24).
fn show_without_focus(w: &WebviewWindow) {
    let _ = w.unminimize();
    let _ = w.show();
    let _ = w.set_always_on_top(true);
    #[cfg(target_os = "linux")]
    let _ = w.request_user_attention(Some(tauri::UserAttentionType::Critical));
    let w = w.clone();
    std::thread::spawn(move || {
        std::thread::sleep(std::time::Duration::from_millis(600));
        let _ = w.set_always_on_top(false);
    });
}

/// Whether the update reminder card's window already exists. The updater
/// tick asks this each second, so it never re-shows a card that is up.
pub fn update_card_open(app: &AppHandle) -> bool {
    app.get_webview_window(UPDATE_LABEL).is_some()
}

/// Opens the update reminder card, or brings it forward without focus when
/// it is already open. Built on its own thread, like `open`, for the same
/// reason; `focused(false)` keeps the user's typing where it is.
pub fn open_update(app: &AppHandle, title: &str) -> tauri::Result<()> {
    if let Some(w) = app.get_webview_window(UPDATE_LABEL) {
        show_without_focus(&w);
        return Ok(());
    }
    let (app, title) = (app.clone(), title.to_string());
    std::thread::spawn(move || {
        let built = WebviewWindowBuilder::new(&app, UPDATE_LABEL, WebviewUrl::App("update.html".into()))
            .title(&title)
            .inner_size(WINDOW_WIDTH, WINDOW_HEIGHT)
            .resizable(false)
            .maximizable(false)
            .decorations(false)
            .transparent(true)
            .shadow(false)
            .visible(false)
            .focused(false)
            .always_on_top(true)
            .build();
        match built {
            Ok(w) => {
                place_update(&app, &w);
                show_without_focus(&w);
            }
            Err(e) => crate::log::line(&format!("could not open window {UPDATE_LABEL}: {e:#}")),
        }
    });
    Ok(())
}

/// Opens `download.html?{query}` in a window called `label`, or brings an
/// existing one forward.
///
/// The window is built on its own thread. Building one on the main thread,
/// which is where synchronous commands run, deadlocks WebView2 on Windows:
/// pasting a YouTube link froze the whole app (#4).
pub fn open(app: &AppHandle, label: &str, query: &str, title: &str) -> tauri::Result<()> {
    if let Some(w) = app.get_webview_window(label) {
        bring_to_front(&w);
        return Ok(());
    }
    let (app, label, query, title) = (app.clone(), label.to_string(), query.to_string(), title.to_string());
    std::thread::spawn(move || {
        // Transparent and frameless: the page draws the whole window (rounded
        // card and shadow), so no native frame, border or unpainted edge shows.
        let built = WebviewWindowBuilder::new(&app, &label, WebviewUrl::App(format!("download.html?{query}").into()))
            .title(&title)
            .inner_size(WINDOW_WIDTH, WINDOW_HEIGHT)
            .resizable(false)
            .maximizable(false)
            .decorations(false)
            .transparent(true)
            .shadow(false)
            .visible(false)
            .focused(true)
            .always_on_top(true)
            .build();
        match built {
            Ok(w) => {
                place(&app, &w);
                bring_to_front(&w);
            }
            Err(e) => crate::log::line(&format!("could not open window {label}: {e:#}")),
        }
    });
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn cards_sit_in_the_middle_and_cascade() {
        let area = (0, 0, 1920, 1040);
        assert_eq!(center(area, (432, 560), 0, 1.0), (744, 240));
        assert_eq!(center(area, (432, 560), 1, 1.0), (772, 268));
        assert_eq!(center(area, (432, 560), 6, 1.0), (744, 240));
        // A second screen to the left, and a card taller than the screen.
        assert_eq!(center((-1280, 0, 1280, 500), (432, 560), 0, 1.0), (-856, 0));
    }

    #[test]
    fn the_update_card_sits_in_the_bottom_right() {
        let area = (0, 0, 1920, 1040);
        assert_eq!(bottom_right(area, (432, 560)), (1488, 480));
        // A second screen to the left.
        assert_eq!(bottom_right((-1280, 0, 1280, 500), (432, 300)), (-432, 200));
        // Taller than the screen: it sits at the top instead of leaving it.
        assert_eq!(bottom_right((0, 0, 800, 500), (432, 560)), (368, 0));
    }

    #[test]
    fn the_update_card_grows_upwards_from_its_bottom_edge() {
        assert_eq!(grow_up(480, 560, 300, 0), (740, 300));
        assert_eq!(grow_up(740, 300, 560, 0), (480, 560));
        // Near the top it keeps that edge and grows down at full height.
        assert_eq!(grow_up(20, 300, 560, 0), (0, 560));
    }

    #[test]
    fn a_card_follows_the_page_when_windows_enlarges_text() {
        // Text at 120% on a screen at 125%: the page's pixels are 1.5 wide.
        let expected = if cfg!(windows) { 1.5 } else { 1.25 };
        assert_eq!(page_scale(1.25, 1.5), expected);
        // A ratio that makes no sense leaves the screen's own.
        for bad in [0.0, -1.0, f64::NAN, f64::INFINITY, 400.0] {
            assert_eq!(page_scale(1.25, bad), 1.25);
        }
        // It widens around its middle, stays put at the same width, and
        // stays on the screen.
        assert_eq!(widen_around_middle(690, 540, 648, (0, 1920)), 636);
        assert_eq!(widen_around_middle(-30, 540, 540, (0, 1920)), -30);
        assert_eq!(widen_around_middle(10, 540, 648, (0, 1920)), 0);
        assert_eq!(widen_around_middle(1370, 540, 648, (0, 1920)), 1272);
    }

    #[test]
    fn cards_keep_their_top_edge_as_they_grow_and_shrink() {
        let screen = (0, 1040);
        assert_eq!(grow_down(240, 560, 300, screen), 240);
        assert_eq!(grow_down(240, 300, 788, screen), 240);
        // No room below: up by what is missing, but never past the top.
        assert_eq!(grow_down(500, 300, 640, screen), 400);
        assert_eq!(grow_down(500, 300, 1200, screen), 0);
        // Dragged partly off the screen: it isn't pulled back in.
        assert_eq!(grow_down(-50, 300, 560, screen), -50);
        assert_eq!(grow_down(900, 300, 280, screen), 900);
        assert_eq!(grow_down(900, 300, 560, screen), 640);
        // An unknown screen.
        assert_eq!(grow_down(370, 300, 560, (i32::MIN, i32::MAX)), 370);
    }

    #[test]
    fn a_window_widens_around_its_middle_within_the_screen() {
        let screen = (0, 1040);
        assert_eq!(resize_around_middle(240, 560, 300, screen), 370);
        assert_eq!(resize_around_middle(370, 300, 560, screen), 240);
        // Near the top or the bottom it grows into the screen.
        assert_eq!(resize_around_middle(20, 300, 560, screen), 0);
        assert_eq!(resize_around_middle(700, 300, 560, screen), 480);
        // Dragged partly off the screen: that edge stays where it is.
        assert_eq!(resize_around_middle(-50, 300, 560, screen), -50);
        assert_eq!(resize_around_middle(900, 300, 560, screen), 640);
        // An unknown screen.
        assert_eq!(resize_around_middle(370, 300, 560, (i32::MIN, i32::MAX)), 240);
    }
}
