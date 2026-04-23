
-- Fix: All policies on user_devices and active_sessions are RESTRICTIVE (no access possible)
-- Drop all and recreate as PERMISSIVE

-- active_sessions: drop restrictive policies
DROP POLICY IF EXISTS "Admins can manage all sessions" ON public.active_sessions;
DROP POLICY IF EXISTS "Users can delete own sessions" ON public.active_sessions;
DROP POLICY IF EXISTS "Users can insert own sessions" ON public.active_sessions;
DROP POLICY IF EXISTS "Users can update own sessions" ON public.active_sessions;
DROP POLICY IF EXISTS "Users can view own sessions" ON public.active_sessions;

-- active_sessions: recreate as PERMISSIVE
CREATE POLICY "Users can view own sessions" ON public.active_sessions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own sessions" ON public.active_sessions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own sessions" ON public.active_sessions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own sessions" ON public.active_sessions FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage all sessions" ON public.active_sessions FOR ALL USING (public.has_role(auth.uid(), 'admin'));

-- user_devices: drop restrictive policies
DROP POLICY IF EXISTS "Admins can manage all devices" ON public.user_devices;
DROP POLICY IF EXISTS "Users can delete own devices" ON public.user_devices;
DROP POLICY IF EXISTS "Users can insert own devices" ON public.user_devices;
DROP POLICY IF EXISTS "Users can update own devices" ON public.user_devices;
DROP POLICY IF EXISTS "Users can view own devices" ON public.user_devices;

-- user_devices: recreate as PERMISSIVE
CREATE POLICY "Users can view own devices" ON public.user_devices FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own devices" ON public.user_devices FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own devices" ON public.user_devices FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own devices" ON public.user_devices FOR DELETE USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage all devices" ON public.user_devices FOR ALL USING (public.has_role(auth.uid(), 'admin'));
