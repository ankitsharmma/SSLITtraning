/**
 * Resolve lesson video_url into an embeddable iframe src or direct video src.
 * Supports YouTube URLs, Google Drive file IDs, and full Drive URLs.
 */
export type VideoEmbedResult =
  | { kind: "iframe"; src: string; allow: string }
  | { kind: "video"; src: string };

const YT_RE = /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/)([a-zA-Z0-9_-]{11})/;

/** Google Drive file IDs are typically 25–44 chars (alphanumeric, -, _) */
const DRIVE_ID_RE = /^[a-zA-Z0-9_-]{10,}$/;
const DRIVE_URL_RE = /\/file\/d\/([a-zA-Z0-9_-]+)\//;
const DRIVE_OPEN_RE = /[?&]id=([a-zA-Z0-9_-]+)/;

export function extractGoogleDriveFileId(input: string): string | null {
  const s = input.trim();
  if (!s) return null;
  if (DRIVE_ID_RE.test(s) && !s.includes("://") && !s.includes("/")) return s;
  const m1 = s.match(DRIVE_URL_RE);
  if (m1?.[1]) return m1[1];
  const m2 = s.match(DRIVE_OPEN_RE);
  if (m2?.[1]) return m2[1];
  return null;
}

export function resolveLessonVideo(urlOrId: string): VideoEmbedResult | null {
  const raw = urlOrId.trim();
  if (!raw) return null;

  const yt = raw.match(YT_RE);
  if (yt?.[1]) {
    return {
      kind: "iframe",
      src: `https://www.youtube.com/embed/${yt[1]}?rel=0`,
      allow: "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture",
    };
  }

  const driveId = extractGoogleDriveFileId(raw);
  if (driveId) {
    return {
      kind: "iframe",
      src: `https://drive.google.com/file/d/${driveId}/preview`,
      allow: "autoplay",
    };
  }

  if (/^https?:\/\//i.test(raw)) {
    return { kind: "video", src: raw };
  }

  return null;
}
