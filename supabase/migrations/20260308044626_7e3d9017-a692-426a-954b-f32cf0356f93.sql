
-- Update chat_messages to support course-wise discussions
ALTER TABLE public.chat_messages ADD COLUMN IF NOT EXISTS course_id UUID REFERENCES public.courses(id) ON DELETE CASCADE;

-- Drop old generic chat policy and add course-enrollment based policy
DROP POLICY IF EXISTS "Authenticated users can view chat" ON public.chat_messages;
DROP POLICY IF EXISTS "Authenticated users can send chat" ON public.chat_messages;

-- Only enrolled students can view/send chat in a course channel
CREATE POLICY "Enrolled users can view course chat" ON public.chat_messages
  FOR SELECT TO authenticated USING (
    course_id IS NULL 
    OR EXISTS (
      SELECT 1 FROM public.enrollments 
      WHERE enrollments.user_id = auth.uid() AND enrollments.course_id = chat_messages.course_id
    )
    OR public.has_role(auth.uid(), 'admin')
  );

CREATE POLICY "Enrolled users can send course chat" ON public.chat_messages
  FOR INSERT TO authenticated WITH CHECK (
    auth.uid() = user_id AND (
      course_id IS NULL
      OR EXISTS (
        SELECT 1 FROM public.enrollments 
        WHERE enrollments.user_id = auth.uid() AND enrollments.course_id = chat_messages.course_id
      )
      OR public.has_role(auth.uid(), 'admin')
    )
  );
