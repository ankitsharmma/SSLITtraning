import { useState, useMemo, useEffect } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import CourseCard from "@/components/CourseCard";
import { Course, getCategoryLabel } from "@/data/courses";
import { coursesApi } from "@/lib/api";
import { mapDbCourse } from "@/lib/mapDbCourse";
import { useAosRefresh } from "@/hooks/useAosRefresh";
import { Seo } from "@/components/Seo";

const categories = ["all", "web-development", "cloud-devops", "cybersecurity", "data-science"] as const;
const levels = ["all", "beginner", "intermediate", "advanced"] as const;
const sortOptions = [
  { value: "popular", label: "Most Popular" },
  { value: "price-low", label: "Price: Low to High" },
  { value: "price-high", label: "Price: High to Low" },
  { value: "rating", label: "Highest Rated" },
  { value: "newest", label: "Newest" },
];

export default function Courses() {
  const [category, setCategory] = useState<string>("all");
  const [level, setLevel] = useState<string>("all");
  const [sort, setSort] = useState("popular");
  const [search, setSearch] = useState("");
  const [showFilters, setShowFilters] = useState(false);
  const [dbCourses, setDbCourses] = useState<Course[]>([]);
  const [loadingCourses, setLoadingCourses] = useState(true);

  useEffect(() => {
    async function fetchCourses() {
      try {
        const data = await coursesApi.getAll("published=true");
        if (data) setDbCourses(data.map(mapDbCourse));
      } catch {}
      setLoadingCourses(false);
    }
    fetchCourses();
  }, []);

  const filtered = useMemo(() => {
    let result = [...dbCourses];
    if (category !== "all") result = result.filter(c => c.category === category);
    if (level !== "all") result = result.filter(c => c.level === level);
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(c => c.title.toLowerCase().includes(q) || c.shortDescription.toLowerCase().includes(q));
    }
    switch (sort) {
      case "popular": result.sort((a, b) => b.students - a.students); break;
      case "price-low": result.sort((a, b) => a.price - b.price); break;
      case "price-high": result.sort((a, b) => b.price - a.price); break;
      case "rating": result.sort((a, b) => b.rating - a.rating); break;
      case "newest": result.sort((a, b) => (b.badge === "new" ? 1 : 0) - (a.badge === "new" ? 1 : 0)); break;
    }
    return result;
  }, [category, level, sort, search, dbCourses]);

  useAosRefresh(filtered, loadingCourses);

  return (
    <div className="pt-24">
      <Seo
        title="Courses"
        path="/courses"
        description="Browse IT training courses: web development, cloud & DevOps, cybersecurity, and data science. Filter by level, search, and enroll online."
      />
      <section className="bg-secondary py-16 px-6">
        <div className="max-w-7xl mx-auto">
          <h1 className="font-heading text-4xl md:text-5xl font-bold text-secondary-foreground animate-fade-up">
            Our <span className="text-gradient">Courses</span>
          </h1>
          <p className="font-sans text-secondary-foreground/60 mt-4 max-w-lg animate-fade-up" style={{ animationDelay: "0.1s" }}>
            Industry-leading training programs to launch or advance your tech career
          </p>
        </div>
      </section>

      <section className="section-padding">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row gap-4 mb-8">
            <div className="relative flex-1">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <input type="text" placeholder="Search courses..." value={search} onChange={(e) => setSearch(e.target.value)} className="input-field pl-11" />
            </div>
            <select value={sort} onChange={e => setSort(e.target.value)} className="input-field w-full md:w-48">
              {sortOptions.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
            <button onClick={() => setShowFilters(!showFilters)} className="btn-outline inline-flex items-center gap-2 md:hidden">
              <SlidersHorizontal size={16} /> Filters
            </button>
          </div>

          <div className={`flex flex-wrap gap-3 mb-8 ${showFilters ? "block" : "hidden md:flex"}`}>
            <div className="flex flex-wrap gap-2">
              {categories.map(c => (
                <button key={c} onClick={() => setCategory(c)} className={`font-sans text-xs font-medium px-4 py-2 rounded-full border transition-all duration-300 ${category === c ? "bg-primary text-primary-foreground border-primary" : "bg-card text-foreground border-border hover:border-primary hover:text-primary"}`}>
                  {c === "all" ? "All Categories" : getCategoryLabel(c as any)}
                </button>
              ))}
            </div>
            <div className="w-px bg-border hidden md:block" />
            <div className="flex flex-wrap gap-2">
              {levels.map(l => (
                <button key={l} onClick={() => setLevel(l)} className={`font-sans text-xs font-medium px-4 py-2 rounded-full border transition-all duration-300 ${level === l ? "bg-secondary text-secondary-foreground border-secondary" : "bg-card text-foreground border-border hover:border-secondary hover:text-secondary"}`}>
                  {l === "all" ? "All Levels" : l.charAt(0).toUpperCase() + l.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <p className="font-sans text-sm text-muted-foreground mb-6">
            Showing {filtered.length} {filtered.length === 1 ? "course" : "courses"}
          </p>

          {filtered.length === 0 ? (
            <div className="text-center py-20">
              <p className="font-heading text-xl text-muted-foreground">No courses found</p>
              <p className="font-sans text-sm text-muted-foreground mt-2">Try adjusting your filters or search term</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
              {filtered.map((course, i) => (
                <div key={course.id} data-aos="fade-up" data-aos-delay={Math.min(i * 60, 400)}>
                  <CourseCard course={course} />
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
