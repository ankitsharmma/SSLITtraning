import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

function initials(name?: string | null) {
  const n = name?.trim();
  if (!n) return "?";
  const parts = n.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return n.slice(0, 2).toUpperCase();
}

type Props = {
  src?: string | null;
  name?: string | null;
  className?: string;
};

/** Profile image when set; otherwise initials from name (used in navbar & dashboard). */
export function UserAvatar({ src, name, className }: Props) {
  const url = src?.trim() || "";
  return (
    <Avatar className={cn(className)}>
      {url ? <AvatarImage src={url} alt="" className="object-cover" /> : null}
      <AvatarFallback className="bg-primary/15 text-primary text-xs font-semibold">{initials(name)}</AvatarFallback>
    </Avatar>
  );
}
