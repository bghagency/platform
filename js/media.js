// Where a final cut plays from, and where its original downloads from.
import { GOOGLE_API_KEY } from './config.js';

export function driveId(url) {
  const m = String(url || '').match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:[^#]*&)?id=)([\w-]{20,})|[?&]id=([\w-]{20,})/);
  return m ? (m[1] || m[2]) : null;
}
export const isDrive = url => !!driveId(url);
// Drive shows a virus-scan page for big files on its normal links; these two links skip it.
export function playUrl(url) {
  const id = driveId(url);
  if (!id) return url;
  return GOOGLE_API_KEY
    ? `https://www.googleapis.com/drive/v3/files/${id}?alt=media&key=${GOOGLE_API_KEY}`
    : `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t`;
}
export function downloadUrl(url) {
  const id = driveId(url);
  return id ? `https://drive.usercontent.google.com/download?id=${id}&export=download&confirm=t` : url;
}
// Timecode HH:MM:SS:FF from seconds.
export const FPS = [23.976, 24, 25, 29.97, 30, 50, 60];
export function frameOf(sec, fps) { return Math.floor(sec * fps + 1e-6); }
export function tc(sec, fps) {
  const f = frameOf(Math.max(0, sec || 0), fps), r = Math.round(fps);
  const ff = f % r, s = Math.floor(f / r), p = n => String(n).padStart(2, '0');
  return `${p(Math.floor(s / 3600))}:${p(Math.floor(s / 60) % 60)}:${p(s % 60)}:${p(ff)}`;
}
// Seek to the middle of a frame so the browser shows exactly that frame.
export const frameStart = (frame, fps) => (frame + 0.5) / fps;
