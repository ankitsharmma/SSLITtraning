import { Link } from "react-router-dom";
import { Clock, BookOpen, Star, Users } from "lucide-react";
import { Course, getCategoryLabel, getLevelLabel } from "@/data/courses";
import { useCart } from "@/context/CartContext";

interface CourseCardProps {
  course: Course;
}

export default function CourseCard({ course }: CourseCardProps) {
  const { addToCart } = useCart();

  return (
    <div className="course-card group">
      <Link to={`/course/${course.id}`} className="block">
        <div className="relative overflow-hidden aspect-video">
          <img
            src={course.image}
            alt={course.title}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
            loading="lazy"
          />
          {course.badge && (
            <span className={course.badge === "popular" ? "badge-popular" : "badge-new"}>
              {course.badge === "popular" ? "Popular" : "New"}
            </span>
          )}
          <div className="absolute top-3 right-3 bg-secondary/80 backdrop-blur-sm text-secondary-foreground text-xs font-medium px-2.5 py-1 rounded-lg">
            {getLevelLabel(course.level)}
          </div>
        </div>
      </Link>

      <div className="p-5">
        <div className="text-xs font-medium text-primary mb-2">{getCategoryLabel(course.category)}</div>
        <Link to={`/course/${course.id}`}>
          <h3 className="font-heading text-lg font-semibold text-foreground leading-tight group-hover:text-primary transition-colors duration-300 line-clamp-2">
            {course.title}
          </h3>
        </Link>
        <p className="font-sans text-sm text-muted-foreground mt-2 line-clamp-2">{course.shortDescription}</p>

        <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
          <span className="flex items-center gap-1"><Clock size={13} />{course.duration}</span>
          <span className="flex items-center gap-1"><BookOpen size={13} />{course.lessons} lessons</span>
        </div>

        <div className="flex items-center gap-2 mt-3">
          <div className="flex items-center gap-1">
            <Star size={13} className="fill-accent text-accent" />
            <span className="text-sm font-semibold text-foreground">{course.rating}</span>
          </div>
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Users size={12} /> {course.students.toLocaleString()} students
          </span>
        </div>

        <div className="flex items-center justify-between mt-5 pt-4 border-t border-border">
          <div className="flex items-baseline gap-2">
            <span className="font-heading text-xl font-bold text-foreground">${course.price}</span>
            {course.originalPrice && (
              <span className="text-sm text-muted-foreground line-through">${course.originalPrice}</span>
            )}
          </div>
          <button
            onClick={(e) => { e.preventDefault(); addToCart(course); }}
            className="bg-primary text-primary-foreground text-xs font-semibold px-4 py-2 rounded-lg hover:shadow-tech-hover transition-all duration-300 hover:-translate-y-0.5"
          >
            Enroll
          </button>
        </div>
      </div>
    </div>
  );
}
