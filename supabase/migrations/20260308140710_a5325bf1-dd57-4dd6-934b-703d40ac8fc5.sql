
-- Lesson completions table for tracking sequential progress
CREATE TABLE public.lesson_completions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  lesson_id UUID NOT NULL REFERENCES public.lessons(id) ON DELETE CASCADE,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  completed_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(user_id, lesson_id)
);

ALTER TABLE public.lesson_completions ENABLE ROW LEVEL SECURITY;

-- Students can view own completions
CREATE POLICY "Users can view own completions" ON public.lesson_completions
  FOR SELECT USING (auth.uid() = user_id);

-- Students can insert own completions
CREATE POLICY "Users can insert own completions" ON public.lesson_completions
  FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Admins can manage all completions
CREATE POLICY "Admins can manage completions" ON public.lesson_completions
  FOR ALL USING (has_role(auth.uid(), 'admin'::app_role));

-- Admin update policy for profiles (for blocking)
CREATE POLICY "Admins can update all profiles" ON public.profiles
  FOR UPDATE USING (has_role(auth.uid(), 'admin'::app_role));

-- Admin delete policy for enrollments
CREATE POLICY "Admins can delete enrollments" ON public.enrollments
  FOR DELETE USING (has_role(auth.uid(), 'admin'::app_role));

-- Enable realtime for enrollments and lesson_completions
ALTER PUBLICATION supabase_realtime ADD TABLE public.lesson_completions;
ALTER PUBLICATION supabase_realtime ADD TABLE public.enrollments;
