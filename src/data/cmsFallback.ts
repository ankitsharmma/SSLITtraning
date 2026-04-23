/**
 * Shown when the CMS API is unreachable so public pages are never empty.
 * Service/team links use slugs so detail pages still resolve if the API is up.
 */
export const CMS_FALLBACK_SERVICES = [
  {
    _id: "custom-software-development",
    slug: "custom-software-development",
    title: "Custom Software Development",
    description:
      "Full-stack web and mobile application development tailored to your business needs. From MVP to enterprise solutions.",
    features: ["React & Node.js Applications", "Mobile App Development", "API Development & Integration", "UI/UX Design"],
    icon: "Code",
    image: "",
    detail: "<p>We deliver end-to-end software solutions for IT teams.</p>",
    order: 0,
    published: true,
  },
  {
    _id: "cloud-infrastructure-devops",
    slug: "cloud-infrastructure-devops",
    title: "Cloud Infrastructure & DevOps",
    description:
      "Design, deploy, and manage scalable cloud infrastructure on AWS, Azure, or GCP with CI/CD pipelines.",
    features: ["Cloud Architecture Design", "Container Orchestration", "CI/CD Pipeline Setup", "24/7 Monitoring"],
    icon: "Server",
    image: "",
    detail: "",
    order: 1,
    published: true,
  },
  {
    _id: "cybersecurity-services",
    slug: "cybersecurity-services",
    title: "Cybersecurity Services",
    description:
      "Protect your business with comprehensive security audits, penetration testing, and compliance consulting.",
    features: ["Security Audits & Assessments", "Penetration Testing", "Compliance (SOC2, ISO 27001)", "Incident Response Planning"],
    icon: "Shield",
    image: "",
    detail: "",
    order: 2,
    published: true,
  },
];

export const CMS_FALLBACK_TEAM = [
  {
    _id: "ahmed-khan",
    slug: "ahmed-khan",
    name: "Ahmed Khan",
    role: "CEO & Founder",
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=800&q=85&fit=crop&crop=faces",
    bio: "Built SSL Cloud from a small training room into a full institute. Former solutions architect; still mentors capstone groups and hiring prep.",
    detail: "",
    order: 0,
    published: true,
  },
  {
    _id: "dr-priya-sharma",
    slug: "dr-priya-sharma",
    name: "Dr. Priya Sharma",
    role: "Head of Academics",
    image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=800&q=85&fit=crop&crop=faces",
    bio: "PhD in CS; ex–Big Tech engineer. Designs curriculum, rubrics, and instructor coaching so courses stay aligned with real interview and job expectations.",
    detail: "",
    order: 1,
    published: true,
  },
  {
    _id: "david-okonkwo",
    slug: "david-okonkwo",
    name: "David Okonkwo",
    role: "Lead Instructor — Cloud & DevOps",
    image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=800&q=85&fit=crop&crop=faces",
    bio: "AWS and Kubernetes specialist with production experience in fintech. Classes stress labs, troubleshooting, and outage-style scenarios—not slide-only theory.",
    detail: "",
    order: 2,
    published: true,
  },
  {
    _id: "elena-rodriguez",
    slug: "elena-rodriguez",
    name: "Elena Rodriguez",
    role: "Career & Placement Lead",
    image: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=800&q=85&fit=crop&crop=faces",
    bio: "Partners with hiring managers and alumni on resumes, portfolios, and mock interviews so your skills are backed by a story employers remember.",
    detail: "",
    order: 3,
    published: true,
  },
];

export const CMS_FALLBACK_OFFERS = [
  {
    _id: "offer-1",
    title: "New Year Bootcamp — 25% off",
    description: "Enroll in any featured bootcamp before the deadline and save on tuition.",
    badge: "Limited",
    cta_label: "Browse courses",
    cta_link: "/courses",
    image: "",
    order: 0,
    published: true,
  },
  {
    _id: "offer-2",
    title: "Cloud certification bundle",
    description: "Combine AWS + DevOps courses with extra lab hours.",
    badge: "Bundle",
    cta_label: "View cloud courses",
    cta_link: "/courses",
    image: "",
    order: 1,
    published: true,
  },
];

/** Shown when CMS API is down — matches default backend seed */
export const CMS_FALLBACK_TESTIMONIALS = [
  {
    _id: "fallback-t1",
    name: "Rahul Patel",
    role: "Full-Stack Developer at TechCorp",
    text: "SSL Cloud's bootcamp transformed my career. Within 3 months of completing the program, I landed my dream job.",
    rating: 5,
    image: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&q=80",
    order: 0,
    published: true,
  },
  {
    _id: "fallback-t2",
    name: "Sarah Kim",
    role: "Cloud Engineer at AWS",
    text: "The AWS certification course was incredibly well-structured. The hands-on labs made all the difference in my preparation.",
    rating: 5,
    image: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&q=80",
    order: 1,
    published: true,
  },
  {
    _id: "fallback-t3",
    name: "Marcus Johnson",
    role: "Security Analyst at CyberDefend",
    text: "Best cybersecurity training I've found online. The instructors are actual industry professionals with real-world experience.",
    rating: 5,
    image: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&q=80",
    order: 2,
    published: true,
  },
];

export const CMS_FALLBACK_SITE = {
  site_name: "SSL Cloud IT Training",
  contact_email: "info@sslcloud.com",
  phone: "+1 (555) 123-4567",
  logo_url: "",
  favicon_url: "",
  address: "Technology Park, Building A\nSector 62, Noida 201301\nIndia",
  office_hours: "Monday – Friday: 9:00 AM – 6:00 PM\nSaturday: 10:00 AM – 4:00 PM",
};
