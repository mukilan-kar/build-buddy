-- Confidence challenge library
CREATE TABLE public.confidence_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text NOT NULL,
  difficulty text NOT NULL DEFAULT 'Easy',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.confidence_challenges TO authenticated;
GRANT ALL ON public.confidence_challenges TO service_role;
ALTER TABLE public.confidence_challenges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed in users can view confidence challenges" ON public.confidence_challenges FOR SELECT TO authenticated USING (true);

-- Confidence progress
CREATE TABLE public.confidence_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  challenge_id uuid NOT NULL REFERENCES public.confidence_challenges(id) ON DELETE CASCADE,
  completed boolean NOT NULL DEFAULT true,
  completed_on date NOT NULL DEFAULT (now() AT TIME ZONE 'utc')::date,
  completed_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, challenge_id, completed_on)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.confidence_progress TO authenticated;
GRANT ALL ON public.confidence_progress TO service_role;
ALTER TABLE public.confidence_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own confidence progress" ON public.confidence_progress FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own confidence progress" ON public.confidence_progress FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own confidence progress" ON public.confidence_progress FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own confidence progress" ON public.confidence_progress FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX confidence_progress_user_idx ON public.confidence_progress (user_id, completed_on DESC);

-- Confidence journal
CREATE TABLE public.confidence_journal (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  category text NOT NULL DEFAULT 'Achievement',
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.confidence_journal TO authenticated;
GRANT ALL ON public.confidence_journal TO service_role;
ALTER TABLE public.confidence_journal ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own confidence journal" ON public.confidence_journal FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own confidence journal" ON public.confidence_journal FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own confidence journal" ON public.confidence_journal FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own confidence journal" ON public.confidence_journal FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE TRIGGER update_confidence_journal_updated_at BEFORE UPDATE ON public.confidence_journal FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Affirmations library
CREATE TABLE public.affirmations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL,
  text text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.affirmations TO authenticated;
GRANT ALL ON public.affirmations TO service_role;
ALTER TABLE public.affirmations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed in users can view affirmations" ON public.affirmations FOR SELECT TO authenticated USING (true);

CREATE TABLE public.affirmation_favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  affirmation_id uuid REFERENCES public.affirmations(id) ON DELETE CASCADE,
  custom_text text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, affirmation_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.affirmation_favorites TO authenticated;
GRANT ALL ON public.affirmation_favorites TO service_role;
ALTER TABLE public.affirmation_favorites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own favorite affirmations" ON public.affirmation_favorites FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own favorite affirmations" ON public.affirmation_favorites FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own favorite affirmations" ON public.affirmation_favorites FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- Communication challenges
CREATE TABLE public.communication_challenges (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  scenario text,
  description text NOT NULL DEFAULT '',
  category text NOT NULL,
  difficulty text NOT NULL DEFAULT 'Easy',
  kind text NOT NULL DEFAULT 'challenge',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.communication_challenges TO authenticated;
GRANT ALL ON public.communication_challenges TO service_role;
ALTER TABLE public.communication_challenges ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Signed in users can view communication challenges" ON public.communication_challenges FOR SELECT TO authenticated USING (true);

-- Communication progress
CREATE TABLE public.communication_progress (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  challenge_id uuid NOT NULL REFERENCES public.communication_challenges(id) ON DELETE CASCADE,
  category text NOT NULL,
  response text,
  ai_feedback jsonb,
  skill_score integer,
  completed_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.communication_progress TO authenticated;
GRANT ALL ON public.communication_progress TO service_role;
ALTER TABLE public.communication_progress ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view their own communication progress" ON public.communication_progress FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert their own communication progress" ON public.communication_progress FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own communication progress" ON public.communication_progress FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete their own communication progress" ON public.communication_progress FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE INDEX communication_progress_user_idx ON public.communication_progress (user_id, completed_at DESC);

-- Seed: confidence challenges
INSERT INTO public.confidence_challenges (title, description, difficulty, sort_order) VALUES
('Give yourself one genuine compliment', 'Say one kind, true thing about yourself out loud or in writing today.', 'Easy', 1),
('Write three things you are good at', 'List three skills or qualities you genuinely have. No modesty needed.', 'Easy', 2),
('Practice positive self-talk', 'When you notice a harsh thought today, gently rephrase it as you would for a friend.', 'Easy', 3),
('Share one idea with someone', 'Offer one thought or suggestion to a friend, classmate or colleague today.', 'Medium', 4),
('Speak up once in a conversation', 'Add your voice once in a group conversation, even briefly.', 'Medium', 5),
('Ask a question when you normally stay silent', 'Ask that question you would usually keep to yourself.', 'Medium', 6),
('Try something new today', 'Pick one small unfamiliar thing and give it a try.', 'Medium', 7),
('Complete one task you have been avoiding', 'Choose the smallest version of it and finish it today.', 'Hard', 8);

-- Seed: affirmations
INSERT INTO public.affirmations (category, text) VALUES
('Self-Worth', 'I am enough exactly as I am today.'),
('Self-Worth', 'My value does not depend on being perfect.'),
('Self-Worth', 'I deserve kindness, including my own.'),
('Self-Worth', 'I am allowed to take up space.'),
('Achievement', 'Small steps I take today still count as progress.'),
('Achievement', 'I have handled hard things before and learned from them.'),
('Achievement', 'I am capable of learning what I do not yet know.'),
('Achievement', 'Effort matters more than instant results.'),
('Resilience', 'Difficult moments pass, and I can move through them.'),
('Resilience', 'I can rest and still keep going.'),
('Resilience', 'Setbacks are information, not proof of failure.'),
('Resilience', 'I am steadier than I sometimes feel.'),
('Social Confidence', 'My voice is worth hearing.'),
('Social Confidence', 'I can be myself around other people.'),
('Social Confidence', 'It is okay to take a moment before I answer.'),
('Social Confidence', 'I can start a conversation and see where it goes.');

-- Seed: communication challenges
INSERT INTO public.communication_challenges (title, description, category, difficulty, kind, sort_order) VALUES
('Practice active listening today', 'In one conversation, listen fully without planning your reply. Summarise what you heard before responding.', 'Active Listening', 'Easy', 'challenge', 1),
('Ask an open-ended question', 'Ask someone a question that cannot be answered with yes or no.', 'Active Listening', 'Easy', 'challenge', 2),
('Express your opinion respectfully', 'Share where you disagree using "I" statements instead of blame.', 'Assertiveness', 'Medium', 'challenge', 3),
('Practice saying no politely', 'Decline one request kindly and without over-explaining.', 'Assertiveness', 'Medium', 'challenge', 4),
('Check in on how someone feels', 'Ask a friend how they are really doing, and reflect their feeling back.', 'Empathy', 'Easy', 'challenge', 5),
('Give constructive feedback', 'Offer feedback that names one strength and one specific suggestion.', 'Conflict Resolution', 'Medium', 'challenge', 6),
('Start a conversation with someone new', 'Introduce yourself to one person you have not spoken with before.', 'Public Speaking', 'Hard', 'challenge', 7),
('Speak for one minute out loud', 'Pick a topic you like and talk about it for a minute, out loud, to yourself or someone else.', 'Public Speaking', 'Medium', 'challenge', 8);

INSERT INTO public.communication_challenges (title, scenario, description, category, difficulty, kind, sort_order) VALUES
('The interrupted meeting', 'Your colleague interrupts you in the middle of your point during a team meeting. Everyone is listening. What would you say?', 'Practice holding your ground calmly.', 'Assertiveness', 'Medium', 'scenario', 11),
('A friend is venting', 'A close friend tells you they failed an important exam and feel hopeless about it. What would you say to them?', 'Practice responding with empathy instead of fixing.', 'Empathy', 'Easy', 'scenario', 12),
('Housemate disagreement', 'Your housemate keeps leaving shared spaces messy and it is starting to bother you. How would you raise it?', 'Practice resolving conflict without blame.', 'Conflict Resolution', 'Medium', 'scenario', 13),
('Listening under pressure', 'A classmate is explaining a group project idea quickly and you are unsure you understood. What do you say to check?', 'Practice reflective listening.', 'Active Listening', 'Easy', 'scenario', 14),
('A short presentation intro', 'You have to open a five-minute class presentation about a project you worked on. Write your opening lines.', 'Practice a clear, confident opening.', 'Public Speaking', 'Hard', 'scenario', 15),
('Declining extra work', 'A teammate asks you to take on extra work when you are already at capacity. How do you respond?', 'Practice a kind, firm no.', 'Assertiveness', 'Medium', 'scenario', 16);