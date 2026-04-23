import { createContext, useContext, useMemo, useState, type ReactNode } from "react";

export type ChatCourseMeta = { courseTitle?: string; courseDescription?: string };

type Ctx = {
  meta: ChatCourseMeta;
  setChatCourseMeta: (m: ChatCourseMeta) => void;
};

const ChatCourseContext = createContext<Ctx | null>(null);

export function ChatCourseProvider({ children }: { children: ReactNode }) {
  const [meta, setChatCourseMeta] = useState<ChatCourseMeta>({});
  const value = useMemo(() => ({ meta, setChatCourseMeta }), [meta]);
  return <ChatCourseContext.Provider value={value}>{children}</ChatCourseContext.Provider>;
}

export function useChatCourseMeta() {
  const ctx = useContext(ChatCourseContext);
  if (!ctx) {
    return {
      courseTitle: undefined as string | undefined,
      courseDescription: undefined as string | undefined,
      setChatCourseMeta: (_m: ChatCourseMeta) => {},
    };
  }
  return { ...ctx.meta, setChatCourseMeta: ctx.setChatCourseMeta };
}
