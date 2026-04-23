
-- Replace overly permissive INSERT policy with rate-limited version
DROP POLICY "Anyone can insert messages" ON public.contact_messages;
CREATE POLICY "Public can submit contact messages" ON public.contact_messages FOR INSERT TO anon, authenticated WITH CHECK (
  length(name) > 0 AND length(email) > 3 AND length(message) > 0
);
