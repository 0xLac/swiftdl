// Notes and errors that Rust sends in English, for i18n.ts to translate. Only
// the ones people are likely to meet are here; a rare technical error stays in
// English, which is also easier to search for. Keep them word for word as in
// Rust, with {name} where a value goes. tools/languages.mjs checks they exist.
export const BACKEND = [
  // While a download is being prepared or finished
  "Getting {tool}", "Unpacking {tool}", "Updating {tool}", "Clearing yt-dlp cache",
  "Starting", "Retrying", "Finishing", "Getting video details", "Joining video and audio", "Merging video and audio",
  "Checking the file", "Finding peers", "Checking existing pieces", "Downloading from {n} peers", "{n} seeding",
  "A file with that name already exists", "That name can't be used", "Only finished downloads can be renamed",
  "The file is no longer at its saved location", "Couldn't rename the file: {error}", "Download not found",
  // Links
  "Only web, ftp and magnet links and .torrent files are supported", "File name is empty", "That isn't a web link",
  "That's a large file, not a web page", "This link opens a web page, not a file. The site may need you to sign in or confirm first.",
  "The link may have expired or the site may require you to sign in. Open the original page and click the download again to try to continue. ({reason})",
  "Pause the download first",
  // Connections and files
  "server returned {status}", "could not connect to {address}", "not enough disk space?",
  "This server no longer allows resuming. The partial file has been kept. Try the original link again or choose a different file name.",
  "The saved progress no longer matches this file. The partial file has been kept. Check the link or choose a different file name for a new download.",
  "The file's SHA-256 doesn't match. Expected {want}, got {got}. It may be corrupted or not the file you meant.",
  // Videos, torrents and debrid services
  "Spotify's music is copy-protected, so SwiftDL can't download it.",
  "The site didn't answer in {n} seconds. Check your connection and try again.",
  "This site needs a JavaScript runtime for yt-dlp. Install Node.js or Deno, then try again.",
  "The site no longer gives out this stream link. Such links can expire or work only once: play the video again in the browser, then use SwiftDL on it.",
  "This site needs you to be signed in. Download it with the SwiftDL extension in a browser where you're signed in, so your session is passed on.",
  "this video is protected ({kind}) and can't be downloaded", "live streams can't be downloaded yet",
  "that playlist has no videos SwiftDL can download", "couldn't find anyone sharing this torrent",
  "the API key isn't valid. Check it in Settings.",
  // A video's qualities
  "Audio only", "Best quality",
];
