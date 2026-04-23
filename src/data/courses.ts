export interface Course {
  id: string;
  dbId?: string; // actual UUID from database
  title: string;
  price: number;
  originalPrice?: number;
  category: "web-development" | "cloud-devops" | "cybersecurity" | "data-science";
  level: "beginner" | "intermediate" | "advanced";
  duration: string;
  lessons: number;
  description: string;
  shortDescription: string;
  syllabus: string[];
  instructor: string;
  image: string;
  badge?: "popular" | "new";
  rating: number;
  students: number;
  certificate: boolean;
}

export const courses: Course[] = [
  // Web Development
  {
    id: "web-001",
    title: "Full-Stack Web Development Bootcamp",
    price: 499,
    originalPrice: 799,
    category: "web-development",
    level: "beginner",
    duration: "16 weeks",
    lessons: 120,
    description: "Master modern web development from scratch. Learn HTML, CSS, JavaScript, React, Node.js, and deploy real-world projects. This comprehensive bootcamp takes you from zero to job-ready with hands-on projects and mentor support.",
    shortDescription: "HTML, CSS, JavaScript, React & Node.js — zero to hero",
    syllabus: ["HTML5 & CSS3 Fundamentals", "JavaScript ES6+ & TypeScript", "React & State Management", "Node.js & Express APIs", "Databases (SQL & MongoDB)", "Deployment & CI/CD"],
    instructor: "Arjun Mehta",
    image: "https://images.unsplash.com/photo-1498050108023-c5249f4df085?w=800&q=80",
    badge: "popular",
    rating: 4.9,
    students: 2840,
    certificate: true,
  },
  {
    id: "web-002",
    title: "Advanced React & Next.js Masterclass",
    price: 349,
    category: "web-development",
    level: "advanced",
    duration: "8 weeks",
    lessons: 64,
    description: "Deep-dive into advanced React patterns, server-side rendering with Next.js, performance optimization, and building production-grade applications with modern tooling.",
    shortDescription: "Advanced React patterns, SSR, performance & Next.js",
    syllabus: ["Advanced React Patterns", "Next.js App Router & SSR", "State Management at Scale", "Testing & Performance", "Authentication & Authorization", "Production Deployment"],
    instructor: "Sarah Chen",
    image: "https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800&q=80",
    badge: "new",
    rating: 4.8,
    students: 1250,
    certificate: true,
  },
  {
    id: "web-003",
    title: "UI/UX Design for Developers",
    price: 249,
    category: "web-development",
    level: "intermediate",
    duration: "6 weeks",
    lessons: 42,
    description: "Bridge the gap between design and development. Learn Figma, design systems, accessibility best practices, and create beautiful, user-centered interfaces.",
    shortDescription: "Figma, design systems, accessibility & UI patterns",
    syllabus: ["Design Fundamentals", "Figma Mastery", "Design Systems & Tokens", "Accessibility (WCAG)", "Responsive Design Patterns", "Prototyping & Handoff"],
    instructor: "Lisa van Dijk",
    image: "https://images.unsplash.com/photo-1561070791-2526d30994b5?w=800&q=80",
    rating: 4.7,
    students: 980,
    certificate: true,
  },
  // Cloud & DevOps
  {
    id: "cloud-001",
    title: "AWS Cloud Practitioner Certification",
    price: 399,
    originalPrice: 599,
    category: "cloud-devops",
    level: "beginner",
    duration: "10 weeks",
    lessons: 78,
    description: "Prepare for the AWS Cloud Practitioner certification exam. Learn cloud concepts, AWS services, security, pricing, and architecture fundamentals with hands-on labs.",
    shortDescription: "AWS fundamentals, certification prep & hands-on labs",
    syllabus: ["Cloud Computing Concepts", "AWS Core Services (EC2, S3, RDS)", "Security & Compliance", "Billing & Pricing Models", "Architecture Best Practices", "Exam Preparation & Practice"],
    instructor: "David Okonkwo",
    image: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&q=80",
    badge: "popular",
    rating: 4.9,
    students: 3200,
    certificate: true,
  },
  {
    id: "cloud-002",
    title: "Docker & Kubernetes Masterclass",
    price: 449,
    category: "cloud-devops",
    level: "intermediate",
    duration: "12 weeks",
    lessons: 88,
    description: "Master containerization and orchestration. Build, ship, and run applications with Docker and Kubernetes. Includes microservices architecture and CI/CD pipelines.",
    shortDescription: "Containers, orchestration, microservices & CI/CD",
    syllabus: ["Docker Fundamentals", "Docker Compose & Networking", "Kubernetes Architecture", "Deployments & Services", "Helm Charts & Monitoring", "CI/CD with GitHub Actions"],
    instructor: "Mikhail Petrov",
    image: "https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?w=800&q=80",
    rating: 4.8,
    students: 1680,
    certificate: true,
  },
  // Cybersecurity
  {
    id: "sec-001",
    title: "Ethical Hacking & Penetration Testing",
    price: 549,
    originalPrice: 799,
    category: "cybersecurity",
    level: "intermediate",
    duration: "14 weeks",
    lessons: 96,
    description: "Learn ethical hacking methodologies, vulnerability assessment, and penetration testing. Gain practical skills in network security, web app testing, and security reporting.",
    shortDescription: "Ethical hacking, pen testing & vulnerability assessment",
    syllabus: ["Security Fundamentals & Networking", "Reconnaissance & Scanning", "Exploitation Techniques", "Web Application Security", "Wireless Network Attacks", "Reporting & Remediation"],
    instructor: "Elena Rodriguez",
    image: "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&q=80",
    badge: "popular",
    rating: 4.9,
    students: 2100,
    certificate: true,
  },
  {
    id: "sec-002",
    title: "CompTIA Security+ Certification Prep",
    price: 379,
    category: "cybersecurity",
    level: "beginner",
    duration: "10 weeks",
    lessons: 72,
    description: "Comprehensive preparation for the CompTIA Security+ exam. Cover threats, vulnerabilities, architecture, operations, and incident response with practice exams.",
    shortDescription: "CompTIA Security+ exam prep with practice tests",
    syllabus: ["Threats & Vulnerabilities", "Architecture & Design", "Implementation", "Operations & Incident Response", "Governance & Compliance", "Practice Exams & Review"],
    instructor: "James Wilson",
    image: "https://images.unsplash.com/photo-1563986768609-322da13575f2?w=800&q=80",
    badge: "new",
    rating: 4.7,
    students: 1450,
    certificate: true,
  },
  // Data Science
  {
    id: "data-001",
    title: "Python for Data Science & AI",
    price: 449,
    originalPrice: 699,
    category: "data-science",
    level: "beginner",
    duration: "14 weeks",
    lessons: 104,
    description: "Learn Python programming and apply it to data analysis, machine learning, and AI. Covers pandas, scikit-learn, TensorFlow, and real-world projects with industry datasets.",
    shortDescription: "Python, pandas, ML, TensorFlow & real-world projects",
    syllabus: ["Python Programming Fundamentals", "Data Analysis with Pandas", "Data Visualization", "Machine Learning with Scikit-learn", "Deep Learning with TensorFlow", "Capstone Project"],
    instructor: "Dr. Priya Sharma",
    image: "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800&q=80",
    badge: "popular",
    rating: 4.9,
    students: 3500,
    certificate: true,
  },
  {
    id: "data-002",
    title: "SQL & Database Management",
    price: 199,
    category: "data-science",
    level: "beginner",
    duration: "6 weeks",
    lessons: 48,
    description: "Master SQL from basics to advanced queries. Learn database design, optimization, and work with PostgreSQL and MySQL. Essential for any data or backend role.",
    shortDescription: "SQL mastery, database design & optimization",
    syllabus: ["SQL Fundamentals", "Joins & Subqueries", "Aggregations & Window Functions", "Database Design & Normalization", "Performance Optimization", "Real-World Projects"],
    instructor: "Tom Anderson",
    image: "https://images.unsplash.com/photo-1544383835-bda2bc66a55d?w=800&q=80",
    rating: 4.8,
    students: 2200,
    certificate: true,
  },
  {
    id: "data-003",
    title: "Power BI & Data Visualization",
    price: 279,
    category: "data-science",
    level: "intermediate",
    duration: "8 weeks",
    lessons: 56,
    description: "Transform raw data into compelling visual stories. Master Power BI, create interactive dashboards, and learn data storytelling techniques used by Fortune 500 companies.",
    shortDescription: "Power BI dashboards, DAX & data storytelling",
    syllabus: ["Power BI Interface & Data Import", "Data Modeling & Relationships", "DAX Formulas", "Interactive Visualizations", "Dashboard Design Principles", "Publishing & Sharing"],
    instructor: "Maria Gonzalez",
    image: "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800&q=80",
    badge: "new",
    rating: 4.7,
    students: 890,
    certificate: true,
  },
];

export const getCategoryLabel = (category: Course["category"]): string => {
  const map: Record<Course["category"], string> = {
    "web-development": "Web Development",
    "cloud-devops": "Cloud & DevOps",
    "cybersecurity": "Cybersecurity",
    "data-science": "Data Science",
  };
  return map[category];
};

export const getLevelLabel = (level: Course["level"]): string => {
  const map: Record<Course["level"], string> = {
    beginner: "Beginner",
    intermediate: "Intermediate",
    advanced: "Advanced",
  };
  return map[level];
};
