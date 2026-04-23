import type { LucideIcon } from "lucide-react";
import { Code, Server, Shield, BarChart3, Users, Headphones, Sparkles } from "lucide-react";

const MAP: Record<string, LucideIcon> = {
  Code,
  Server,
  Shield,
  BarChart3,
  Users,
  Headphones,
};

export function getCmsIcon(name: string): LucideIcon {
  return MAP[name] || Sparkles;
}
