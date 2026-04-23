
-- Add unique constraint for attendance upsert (if not exists)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'student_attendance_user_course_date_unique'
  ) THEN
    ALTER TABLE public.student_attendance 
    ADD CONSTRAINT student_attendance_user_course_date_unique 
    UNIQUE (user_id, course_id, attendance_date);
  END IF;
END $$;
