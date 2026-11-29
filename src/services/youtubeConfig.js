/**
 * Parameters for every embedded YouTube player (ReactPlayer v3 -> youtube-video-element, which
 * forwards them to the embed URL). French captions are turned on by default: YouTube shows the
 * channel's French subtitles or, when there are none, its automatic French captions.
 * https://developers.google.com/youtube/player_parameters
 */
export const YOUTUBE_PLAYER_CONFIG = Object.freeze({
  youtube: Object.freeze({
    cc_load_policy: 1, // show captions by default
    cc_lang_pref: 'fr', // captions in French
    hl: 'fr', // player interface in French
    rel: 0,
    modestbranding: 1
  })
});

/** Seeks a ReactPlayer node (v2 `seekTo` or v3 HTMLMediaElement-like `currentTime`). */
export function seekPlayer(node, seconds) {
  if (!node || !Number.isFinite(seconds)) return;
  try {
    if (typeof node.seekTo === 'function') node.seekTo(seconds, 'seconds');
    else if ('currentTime' in node) node.currentTime = seconds;
  } catch {
    // player not ready yet
  }
}

/** Current time in seconds of a ReactPlayer node or a timeupdate event, else null. */
export function readPlayerTime(nodeOrEvent) {
  const node = nodeOrEvent?.currentTarget || nodeOrEvent;
  if (typeof nodeOrEvent?.playedSeconds === 'number') return nodeOrEvent.playedSeconds;
  if (typeof node?.currentTime === 'number') return node.currentTime;
  if (typeof node?.getCurrentTime === 'function') return node.getCurrentTime();
  return null;
}

/** 11-character YouTube id from a watch/short/embed URL (or a bare id), else ''. */
export function extractYouTubeId(urlOrId) {
  const value = String(urlOrId || '').trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value;
  const match = value.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([A-Za-z0-9_-]{11})/);
  return match ? match[1] : '';
}
