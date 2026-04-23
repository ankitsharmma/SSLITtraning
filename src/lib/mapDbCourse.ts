import { Course } from "@/data/courses";
import { isMongoObjectIdString } from "@/lib/resolveCourseId";

export function mapDbCourse(c: any): Course {
  const mongoId =
    c._id != null
      ? String(c._id)
      : c.id != null && isMongoObjectIdString(String(c.id))
        ? String(c.id)
        : undefined;

  return {
    // Prefer slug for display URLs when present; cart/checkout use dbId for API
    id: c.slug || c.id || c._id || "",
    dbId: mongoId,
    title: c.title,
    price: c.price || 0,
    originalPrice: c.original_price || undefined,
    category: c.category as Course["category"],
    level: c.level as Course["level"],
    duration: c.duration || "",
    lessons: c.lessons || 0,
    description: c.long_description || c.description || "",
    shortDescription: c.description || "",
    syllabus: Array.isArray(c.syllabus) ? c.syllabus.map((s: any) => (typeof s === "string" ? s : s?.title || "")) : [],
    instructor: c.instructor || "",
    image: c.image_url || "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&q=80",
    rating: c.rating || 0,
    students: c.students || 0,
    certificate: true,
    badge: c.featured ? "popular" : undefined,
  };
}
