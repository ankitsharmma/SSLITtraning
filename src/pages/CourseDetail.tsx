import { useParams, Link } from "react-router-dom";
import { useState, useEffect } from "react";
import { ArrowLeft, Clock, BookOpen, Star, Users, Award, CheckCircle, Play } from "lucide-react";
import CourseReviews from "@/components/CourseReviews";
import { Course, getCategoryLabel, getLevelLabel } from "@/data/courses";
import { useCart } from "@/context/CartContext";
import CourseCard from "@/components/CourseCard";
import { coursesApi } from "@/lib/api";
import { mapDbCourse } from "@/lib/mapDbCourse";
import { Seo } from "@/components/Seo";
import { truncateMeta } from "@/lib/seo";

export default function CourseDetail() {
  const { id } = useParams();
  const { addToCart } = useCart();
  const [course, setCourse] = useState<Course | null>(null);
  const [related, setRelated] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchCourse() {
      try {
        const data = await coursesApi.getById(id || "");

        if (data) {
          const mapped = mapDbCourse(data);
          setCourse(mapped);

          try {
            const relatedData = await coursesApi.getAll(`category=${data.category}&published=true&limit=3&exclude=${data._id || data.id}`);
            if (relatedData) setRelated(relatedData.map(mapDbCourse));
          } catch {}
        }
      } catch {}
      setLoading(false);
    }
    fetchCourse();
  }, [id]);

  if (loading) {
    return (
      <>
        <Seo title="Course" path={`/course/${id || ""}`} />
        <div className="pt-32 text-center min-h-screen">
        <div className="animate-pulse">
          <div className="h-8 bg-muted rounded w-64 mx-auto mb-4" />
          <div className="h-4 bg-muted rounded w-48 mx-auto" />
        </div>
        </div>
      </>
    );
  }

  if (!course) {
    return (
      <div className="pt-32 text-center min-h-screen">
        <Seo title="Course not found" path={`/course/${id || ""}`} noindex />
        <h1 className="font-heading text-3xl font-bold text-foreground">Course not found</h1>
        <Link to="/courses" className="btn-primary inline-block mt-6">Browse Courses</Link>
      </div>
    );
  }

  const courseDesc = truncateMeta(course.shortDescription || course.description);

  return (
    <div className="pt-24">
      <Seo
        title={course.title}
        description={courseDesc}
        path={`/course/${id || course.id}`}
        image={course.image?.startsWith("http") ? course.image : null}
      />
      <section className="bg-secondary py-16 px-6">
        <div className="max-w-7xl mx-auto">
          <Link to="/courses" className="inline-flex items-center gap-2 font-sans text-sm text-secondary-foreground/60 hover:text-primary transition-colors mb-6">
            <ArrowLeft size={16} /> Back to Courses
          </Link>
          <div className="grid md:grid-cols-2 gap-12 items-center">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <span className="bg-primary/20 text-primary text-xs font-semibold px-3 py-1 rounded-full">{getCategoryLabel(course.category)}</span>
                <span className="bg-secondary-foreground/10 text-secondary-foreground text-xs font-medium px-3 py-1 rounded-full">{getLevelLabel(course.level)}</span>
              </div>
              <h1 className="font-heading text-3xl md:text-4xl font-bold text-secondary-foreground leading-tight">{course.title}</h1>
              <p className="font-sans text-secondary-foreground/70 mt-4 leading-relaxed">{course.description}</p>

              <div className="flex flex-wrap items-center gap-6 mt-6 text-sm text-secondary-foreground/60">
                <span className="flex items-center gap-1.5"><Star size={14} className="fill-accent text-accent" /> {course.rating} rating</span>
                <span className="flex items-center gap-1.5"><Users size={14} /> {course.students.toLocaleString()} students</span>
                <span className="flex items-center gap-1.5"><Clock size={14} /> {course.duration}</span>
                <span className="flex items-center gap-1.5"><BookOpen size={14} /> {course.lessons} lessons</span>
              </div>

              <p className="font-sans text-sm text-secondary-foreground/50 mt-4">Instructor: <span className="text-secondary-foreground/80 font-medium">{course.instructor}</span></p>

              <div className="flex items-center gap-4 mt-8">
                <div className="flex items-baseline gap-2">
                  <span className="font-heading text-3xl font-bold text-secondary-foreground">${course.price}</span>
                  {course.originalPrice && <span className="text-lg text-secondary-foreground/40 line-through">${course.originalPrice}</span>}
                </div>
                <button onClick={() => addToCart(course)} className="btn-accent">Enroll Now</button>
              </div>
            </div>

            <div className="relative rounded-2xl overflow-hidden shadow-tech-lg">
              <img src={course.image} alt={course.title} className="w-full h-[340px] object-cover" />
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-16 h-16 bg-primary/90 rounded-full flex items-center justify-center shadow-tech-lg cursor-pointer hover:scale-110 transition-transform">
                  <Play size={24} className="text-primary-foreground ml-1" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="section-padding">
        <div className="max-w-7xl mx-auto grid md:grid-cols-3 gap-12">
          <div className="md:col-span-2">
            <h2 className="font-heading text-2xl font-bold text-foreground mb-6">What You'll Learn</h2>
            {course.syllabus.length > 0 ? (
              <div className="space-y-3">
                {course.syllabus.map((item, i) => (
                  <div key={i} className="flex items-start gap-3 p-4 bg-card rounded-xl border border-border">
                    <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center shrink-0">
                      <span className="font-heading text-sm font-bold text-primary">{i + 1}</span>
                    </div>
                    <div><p className="font-sans text-sm font-medium text-foreground">{item}</p></div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-foreground">Syllabus coming soon.</p>
            )}
          </div>

          <div>
            <div className="card-tech p-6 sticky top-28">
              <h3 className="font-heading text-lg font-semibold text-foreground mb-4">This Course Includes</h3>
              <div className="space-y-3">
                {[
                  { icon: Play, text: `${course.lessons} on-demand lessons` },
                  { icon: Clock, text: `${course.duration || "Self-paced"} of content` },
                  { icon: Award, text: "Certificate of completion" },
                  { icon: CheckCircle, text: "Lifetime access" },
                  { icon: Users, text: "Community access" },
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <item.icon size={16} className="text-primary shrink-0" />
                    <span className="font-sans text-sm text-foreground/80">{item.text}</span>
                  </div>
                ))}
              </div>
              <button onClick={() => addToCart(course)} className="btn-accent w-full mt-6">Enroll — ${course.price}</button>
              <p className="font-sans text-xs text-muted-foreground text-center mt-3">30-day money-back guarantee</p>
            </div>
          </div>
        </div>
      </section>

      {course.dbId && (
        <section className="section-padding">
          <div className="max-w-7xl mx-auto">
            <h2 className="font-heading text-2xl font-bold text-foreground mb-6">Student Reviews</h2>
            <CourseReviews courseId={course.dbId} showForm={false} />
          </div>
        </section>
      )}

      {related.length > 0 && (
        <section className="section-padding bg-muted/30">
          <div className="max-w-7xl mx-auto">
            <h2 className="font-heading text-2xl font-bold text-foreground mb-8">Related Courses</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {related.map(c => <CourseCard key={c.id} course={c} />)}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
