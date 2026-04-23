
-- Allow students to insert their own attendance (self-marking)
CREATE POLICY "Students can mark own attendance" ON public.student_attendance
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Allow students to update their own attendance (for same-day corrections)  
CREATE POLICY "Students can update own attendance" ON public.student_attendance
  FOR UPDATE TO authenticated
  USING (auth.uid() = user_id AND attendance_date = CURRENT_DATE);

-- Allow admins to delete attendance records
CREATE POLICY "Admins can delete attendance" ON public.student_attendance
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Allow admins to delete notifications
CREATE POLICY "Admins can delete notifications" ON public.notifications
  FOR DELETE TO authenticated
  USING (public.has_role(auth.uid(), 'admin'::app_role));

-- Allow students to delete their own notifications
CREATE POLICY "Students can delete own notifications" ON public.notifications
  FOR DELETE TO authenticated
  USING (auth.uid() = user_id);
