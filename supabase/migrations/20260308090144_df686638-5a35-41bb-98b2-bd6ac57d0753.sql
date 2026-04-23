
-- Add blocked status to profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS is_blocked boolean NOT NULL DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS block_reason text DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS blocked_at timestamp with time zone DEFAULT null;

-- Create security_violations table
CREATE TABLE IF NOT EXISTS public.security_violations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  user_email text NOT NULL DEFAULT '',
  user_name text NOT NULL DEFAULT '',
  violation_type text NOT NULL DEFAULT '',
  violation_reason text NOT NULL DEFAULT '',
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

ALTER TABLE public.security_violations ENABLE ROW LEVEL SECURITY;

-- Only admins can view/manage security violations
CREATE POLICY "Admins can manage security violations"
  ON public.security_violations FOR ALL
  TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- Enable realtime for security_violations
ALTER PUBLICATION supabase_realtime ADD TABLE public.security_violations;
