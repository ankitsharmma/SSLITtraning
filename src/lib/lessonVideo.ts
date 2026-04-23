import { getBrowserDeviceId } from "./browserDeviceId";
import { getApiBaseUrl } from "./api";

/** Lesson video stored on this server (served only via authenticated stream). */
export function isProtectedLessonUpload(videoUrl: string | null | undefined): boolean {
  return !!videoUrl && /\/uploads\/videos\//i.test(String(videoUrl));
}

/** Admin-uploaded PDF in uploads/pdfs — opened via authenticated route. */
export function isProtectedLessonPdf(url: string | null | undefined): boolean {
  return !!url && /\/uploads\/pdfs\//i.test(String(url));
}

/** When the API is on another origin (VITE_API_URL=https://api.example.com/api), media must use that host or /api/* 404s on the static site. */
function mediaBasePrefix(): string {
  const base = getApiBaseUrl();
  if (base.startsWith("http://") || base.startsWith("https://")) {
    return base.replace(/\/api\/?$/, "");
  }
  return "";
}

function withMediaOrigin(path: string): string {
  const origin = mediaBasePrefix();
  return origin ? `${origin}${path}` : path;
}

/**
 * Authenticated lesson stream URL (token + device id in query — required for `<video>`).
 * Uses absolute origin when `VITE_API_URL` is a full URL so production (SPA + API split) works.
 */
export function buildLessonStreamUrl(lessonId: string, token: string | null): string {
  if (!lessonId || !token) return "";
  const did = encodeURIComponent(getBrowserDeviceId() || "");
  const path = `/api/lessons/stream/${encodeURIComponent(lessonId)}?token=${encodeURIComponent(token)}&did=${did}`;
  return withMediaOrigin(path);
}

export function buildLessonNotesPdfUrl(lessonId: string, token: string | null): string {
  if (!lessonId || !token) return "";
  const did = encodeURIComponent(getBrowserDeviceId() || "");
  const path = `/api/lessons/notes/${encodeURIComponent(lessonId)}/pdf?token=${encodeURIComponent(token)}&did=${did}`;
  return withMediaOrigin(path);
}
