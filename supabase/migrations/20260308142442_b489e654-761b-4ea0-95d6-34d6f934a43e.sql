
-- Quizzes table
CREATE TABLE public.quizzes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  lesson_id UUID REFERENCES public.lessons(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT DEFAULT '',
  pass_percentage INTEGER DEFAULT 70,
  time_limit_minutes INTEGER DEFAULT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Quiz questions
CREATE TABLE public.quiz_questions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  question TEXT NOT NULL,
  options JSONB NOT NULL DEFAULT '[]',
  correct_option INTEGER NOT NULL DEFAULT 0,
  explanation TEXT DEFAULT '',
  order_index INTEGER DEFAULT 0,
  points INTEGER DEFAULT 1
);

-- Quiz attempts
CREATE TABLE public.quiz_attempts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  quiz_id UUID NOT NULL REFERENCES public.quizzes(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  score INTEGER NOT NULL DEFAULT 0,
  total_points INTEGER NOT NULL DEFAULT 0,
  percentage INTEGER NOT NULL DEFAULT 0,
  passed BOOLEAN NOT NULL DEFAULT false,
  answers JSONB DEFAULT '[]',
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  completed_at TIMESTAMPTZ DEFAULT NULL
);

-- Discussion posts
CREATE TABLE public.discussion_posts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  parent_id UUID REFERENCES public.discussion_posts(id) ON DELETE CASCADE,
  title TEXT DEFAULT '',
  content TEXT NOT NULL,
  upvotes INTEGER DEFAULT 0,
  is_pinned BOOLEAN DEFAULT false,
  is_resolved BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Discussion upvotes tracking
CREATE TABLE public.discussion_upvotes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  post_id UUID NOT NULL REFERENCES public.discussion_posts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(post_id, user_id)
);

-- Course reviews
CREATE TABLE public.course_reviews (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_id UUID NOT NULL REFERENCES public.courses(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  review TEXT DEFAULT '',
  is_approved BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(course_id, user_id)
);

-- Coupons
CREATE TABLE public.coupons (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  code TEXT NOT NULL UNIQUE,
  discount_type TEXT NOT NULL DEFAULT 'percentage',
  discount_value NUMERIC NOT NULL DEFAULT 0,
  min_purchase NUMERIC DEFAULT 0,
  max_uses INTEGER DEFAULT NULL,
  used_count INTEGER DEFAULT 0,
  course_id UUID REFERENCES public.courses(id) ON DELETE SET NULL,
  is_active BOOLEAN DEFAULT true,
  expires_at TIMESTAMPTZ DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Coupon usage tracking
CREATE TABLE public.coupon_usage (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  coupon_id UUID NOT NULL REFERENCES public.coupons(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  used_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(coupon_id, user_id)
);

-- Enable RLS on all tables
ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussion_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussion_upvotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.course_reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.coupon_usage ENABLE ROW LEVEL SECURITY;

-- RLS: Quizzes - enrolled users can view, admins manage
CREATE POLICY "Enrolled users can view quizzes" ON public.quizzes FOR SELECT USING (
  EXISTS (SELECT 1 FROM enrollments WHERE enrollments.user_id = auth.uid() AND enrollments.course_id = quizzes.course_id)
  OR has_role(auth.uid(), 'admin')
);
CREATE POLICY "Admins manage quizzes" ON public.quizzes FOR ALL USING (has_role(auth.uid(), 'admin'));

-- RLS: Quiz questions
CREATE POLICY "Enrolled users can view questions" ON public.quiz_questions FOR SELECT USING (
  EXISTS (SELECT 1 FROM quizzes q JOIN enrollments e ON e.course_id = q.course_id WHERE q.id = quiz_questions.quiz_id AND e.user_id = auth.uid())
  OR has_role(auth.uid(), 'admin')
);
CREATE POLICY "Admins manage questions" ON public.quiz_questions FOR ALL USING (has_role(auth.uid(), 'admin'));

-- RLS: Quiz attempts
CREATE POLICY "Users view own attempts" ON public.quiz_attempts FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own attempts" ON public.quiz_attempts FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own attempts" ON public.quiz_attempts FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins manage attempts" ON public.quiz_attempts FOR ALL USING (has_role(auth.uid(), 'admin'));

-- RLS: Discussion posts - enrolled + admin
CREATE POLICY "Enrolled users view discussions" ON public.discussion_posts FOR SELECT USING (
  EXISTS (SELECT 1 FROM enrollments WHERE enrollments.user_id = auth.uid() AND enrollments.course_id = discussion_posts.course_id)
  OR has_role(auth.uid(), 'admin')
);
CREATE POLICY "Enrolled users create posts" ON public.discussion_posts FOR INSERT WITH CHECK (
  auth.uid() = user_id AND (
    EXISTS (SELECT 1 FROM enrollments WHERE enrollments.user_id = auth.uid() AND enrollments.course_id = discussion_posts.course_id)
    OR has_role(auth.uid(), 'admin')
  )
);
CREATE POLICY "Users update own posts" ON public.discussion_posts FOR UPDATE USING (auth.uid() = user_id OR has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage discussions" ON public.discussion_posts FOR ALL USING (has_role(auth.uid(), 'admin'));

-- RLS: Discussion upvotes
CREATE POLICY "Enrolled users manage upvotes" ON public.discussion_upvotes FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Anyone view upvotes" ON public.discussion_upvotes FOR SELECT USING (true);

-- RLS: Course reviews
CREATE POLICY "Anyone view approved reviews" ON public.course_reviews FOR SELECT USING (is_approved = true OR auth.uid() = user_id OR has_role(auth.uid(), 'admin'));
CREATE POLICY "Enrolled users create reviews" ON public.course_reviews FOR INSERT WITH CHECK (
  auth.uid() = user_id AND EXISTS (SELECT 1 FROM enrollments WHERE enrollments.user_id = auth.uid() AND enrollments.course_id = course_reviews.course_id)
);
CREATE POLICY "Users update own reviews" ON public.course_reviews FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Admins manage reviews" ON public.course_reviews FOR ALL USING (has_role(auth.uid(), 'admin'));

-- RLS: Coupons - public can view active, admin manages
CREATE POLICY "Anyone view active coupons" ON public.coupons FOR SELECT USING (is_active = true OR has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins manage coupons" ON public.coupons FOR ALL USING (has_role(auth.uid(), 'admin'));

-- RLS: Coupon usage
CREATE POLICY "Users view own usage" ON public.coupon_usage FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users insert own usage" ON public.coupon_usage FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Admins manage usage" ON public.coupon_usage FOR ALL USING (has_role(auth.uid(), 'admin'));

-- Enable realtime for discussions
ALTER PUBLICATION supabase_realtime ADD TABLE public.discussion_posts;
ALTER PUBLICATION supabase_realtime ADD TABLE public.course_reviews;
ALTER PUBLICATION supabase_realtime ADD TABLE public.quiz_attempts;
