import type { Course } from "@/data/courses";
import { coursesApi } from "@/lib/api";

const OID_RE = /^[a-f0-9]{24}$/;

/** True if string is a 24-char hex MongoDB ObjectId. */
export function isMongoObjectIdString(s: string | undefined | null): boolean {
  return !!s && OID_RE.test(String(s));
}

/**
 * Resolves the real MongoDB course _id for enrollments / payments.
 * Cart items may only have slug-like `id` (e.g. web-001) — we fetch the course from the API.
 */
export async function resolveCourseMongoId(course: Course): Promise<string | null> {
  const raw = course.dbId || course.id;
  if (raw && isMongoObjectIdString(String(raw))) return String(raw);
  if (!raw) return null;
  try {
    const data = await coursesApi.getById(String(raw));
    const id = data?._id ?? data?.id;
    if (id && isMongoObjectIdString(String(id))) return String(id);
  } catch {
    /* ignore */
  }
  return null;
}
