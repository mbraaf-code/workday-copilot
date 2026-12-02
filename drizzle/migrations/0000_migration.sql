CREATE TABLE public.tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL DEFAULT auth.uid(),
  title text NOT NULL,
  deadline text NOT NULL DEFAULT '',
  priority text NOT NULL DEFAULT 'Medium',
  duration integer NOT NULL DEFAULT 60,
  done boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tasks TO authenticated;
GRANT ALL ON public.tasks TO service_role;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own tasks" ON public.tasks FOR SELECT TO authenticated USING (user_id = (select auth.uid()));
CREATE POLICY "Users add own tasks" ON public.tasks FOR INSERT TO authenticated WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users update own tasks" ON public.tasks FOR UPDATE TO authenticated USING (user_id = (select auth.uid())) WITH CHECK (user_id = (select auth.uid()));
CREATE POLICY "Users delete own tasks" ON public.tasks FOR DELETE TO authenticated USING (user_id = (select auth.uid()));
CREATE INDEX tasks_user_created_idx ON public.tasks (user_id, created_at);