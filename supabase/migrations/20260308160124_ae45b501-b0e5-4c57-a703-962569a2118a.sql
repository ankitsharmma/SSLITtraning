
-- 1. Drop the overly permissive public certificate policy
DROP POLICY IF EXISTS "Public can verify certificates by cert_id" ON public.certificates;

-- 2. Create a security definer function for certificate verification
CREATE OR REPLACE FUNCTION public.verify_certificate(_cert_id text)
RETURNS TABLE (
  cert_id text,
  student_name text,
  course_title text,
  instructor text,
  category text,
  issued_at timestamptz
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT c.cert_id, c.student_name, c.course_title, c.instructor, c.category, c.issued_at
  FROM public.certificates c
  WHERE c.cert_id = _cert_id
  LIMIT 1;
$$;

-- 3. Fix enrollment bypass - drop permissive INSERT and replace with admin-only insert
-- (Students should only be enrolled through checkout/payment flow via admin or edge function)
DROP POLICY IF EXISTS "Users can insert own enrollments" ON public.enrollments;

-- Create a policy that only allows admins to insert enrollments
CREATE POLICY "Only admins can insert enrollments"
ON public.enrollments
FOR INSERT
TO authenticated
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));
