-- Quick notes
CREATE TABLE public.quick_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  content text NOT NULL,
  completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.quick_notes TO authenticated;
GRANT ALL ON public.quick_notes TO service_role;
ALTER TABLE public.quick_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own notes" ON public.quick_notes FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own notes" ON public.quick_notes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own notes" ON public.quick_notes FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own notes" ON public.quick_notes FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER update_quick_notes_updated_at BEFORE UPDATE ON public.quick_notes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE INDEX quick_notes_user_created_idx ON public.quick_notes (user_id, created_at DESC);

-- Activities library (shared, read-only for users)
CREATE TABLE public.activities (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  category text NOT NULL,
  description text NOT NULL,
  duration_seconds integer NOT NULL,
  intensity text NOT NULL,
  instructions text[] NOT NULL DEFAULT '{}',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.activities TO authenticated;
GRANT ALL ON public.activities TO service_role;
ALTER TABLE public.activities ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed in users can view activities" ON public.activities FOR SELECT TO authenticated USING (true);

-- Activity completions
CREATE TABLE public.activity_completions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  activity_id uuid NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  before_mood integer,
  after_mood integer,
  duration_seconds integer,
  completed_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.activity_completions TO authenticated;
GRANT ALL ON public.activity_completions TO service_role;
ALTER TABLE public.activity_completions ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own completions" ON public.activity_completions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own completions" ON public.activity_completions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own completions" ON public.activity_completions FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own completions" ON public.activity_completions FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX activity_completions_user_idx ON public.activity_completions (user_id, completed_at DESC);

INSERT INTO public.activities (slug, title, category, description, duration_seconds, intensity, instructions, sort_order) VALUES
('box-breathing', 'Box Breathing', 'breathing', 'An even 4-4-4-4 rhythm to steady a racing mind.', 240, 'Light', ARRAY['Sit comfortably with your back supported.','Inhale gently through your nose for 4 seconds.','Hold softly for 4 seconds.','Exhale slowly through your mouth for 4 seconds.','Hold for 4 seconds, then begin again.'], 1),
('478-breathing', '4-7-8 Breathing', 'breathing', 'A longer exhale to help your body unwind before rest.', 228, 'Moderate', ARRAY['Rest the tip of your tongue behind your front teeth.','Inhale quietly through your nose for 4 seconds.','Hold your breath for 7 seconds.','Exhale slowly through your mouth for 8 seconds.'], 2),
('deep-belly-breathing', 'Deep Belly Breathing', 'breathing', 'Slow diaphragm breathing to release tension in the body.', 260, 'Light', ARRAY['Place one hand on your chest and one on your belly.','Inhale for 5 seconds so your belly rises, not your chest.','Hold briefly for 2 seconds.','Exhale slowly for 6 seconds and let your shoulders drop.'], 3),
('grounding', 'Grounding', 'grounding', 'The 5-4-3-2-1 senses practice to come back to the present.', 300, 'Light', ARRAY['Notice 5 things you can see around you.','Notice 4 things you can physically feel.','Notice 3 things you can hear.','Notice 2 things you can smell.','Notice 1 thing you can taste, then take a slow breath.'], 4),
('body-scan', 'Body Scan', 'relaxation', 'Move attention gently through the body, head to toe.', 420, 'Moderate', ARRAY['Lie down or sit comfortably and close your eyes.','Bring attention to your forehead, jaw and neck.','Move down to your shoulders, arms and hands.','Notice your chest, stomach and lower back.','Finish with your legs and feet, then rest a moment.'], 5),
('progressive-muscle-relaxation', 'Progressive Muscle Relaxation', 'relaxation', 'Tense and release muscle groups to let go of stress.', 480, 'Deep', ARRAY['Tense your feet and calves for 5 seconds, then release.','Tense your thighs and hips, then let go.','Squeeze your hands and arms, then release slowly.','Lift your shoulders to your ears, then drop them.','Scrunch your face gently, release, and rest.'], 6),
('mindfulness', 'Mindfulness', 'mindfulness', 'Simply watch your breath and let thoughts pass by.', 300, 'Light', ARRAY['Settle into a comfortable seat and soften your gaze.','Follow the natural rhythm of your breath.','When a thought arrives, notice it kindly.','Return your attention to the breath, again and again.'], 7);