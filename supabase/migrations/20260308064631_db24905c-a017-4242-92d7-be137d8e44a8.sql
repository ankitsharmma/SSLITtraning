
-- Fix chat_messages RLS: drop all RESTRICTIVE policies and recreate as PERMISSIVE
DROP POLICY IF EXISTS "Admins can manage chat" ON public.chat_messages;
DROP POLICY IF EXISTS "Enrolled users can view course chat" ON public.chat_messages;
DROP POLICY IF EXISTS "Enrolled users can send course chat" ON public.chat_messages;

-- Permissive SELECT: enrolled users or general channel
CREATE POLICY "Users can view chat" ON public.chat_messages
  FOR SELECT TO authenticated USING (
    course_id IS NULL 
    OR EXISTS (
      SELECT 1 FROM public.enrollments 
      WHERE enrollments.user_id = auth.uid() AND enrollments.course_id = chat_messages.course_id
    )
    OR public.has_role(auth.uid(), 'admin')
  );

-- Permissive INSERT: own messages only
CREATE POLICY "Users can send chat" ON public.chat_messages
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

-- Admins full access
CREATE POLICY "Admins manage chat" ON public.chat_messages
  FOR ALL TO authenticated USING (
    public.has_role(auth.uid(), 'admin')
  ) WITH CHECK (
    public.has_role(auth.uid(), 'admin')
  );
