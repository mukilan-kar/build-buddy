import { supabase } from "@/integrations/supabase/client";

export type MoodEntry = {
  id: string;
  user_id: string;
  mood_score: number;
  mood_label: string;
  mood_tags: string[];
  note: string | null;
  created_at: string;
};

export const MOOD_OPTIONS = [
  { label: "Very Sad", emoji: "😢", score: 2 },
  { label: "Sad", emoji: "🙁", score: 4 },
  { label: "Neutral", emoji: "😐", score: 5 },
  { label: "Happy", emoji: "🙂", score: 7 },
  { label: "Very Happy", emoji: "😄", score: 9 },
] as const;

export const MOOD_TAGS = [
  "Anxious",
  "Calm",
  "Stressed",
  "Confident",
  "Tired",
  "Frustrated",
  "Overwhelmed",
  "Energized",
] as const;

export function moodEmoji(label: string | null | undefined) {
  return MOOD_OPTIONS.find((m) => m.label === label)?.emoji ?? "🙂";
}

export function latestMoodQueryOptions(userId: string | undefined) {
  return {
    queryKey: ["mood", "latest", userId] as const,
    enabled: Boolean(userId),
    queryFn: async (): Promise<MoodEntry | null> => {
      if (!userId) return null;
      const { data, error } = await supabase
        .from("mood_entries")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return (data as MoodEntry | null) ?? null;
    },
  };
}

export async function saveMoodEntry(input: {
  userId: string;
  moodLabel: string;
  moodScore: number;
  moodTags: string[];
  note: string;
}) {
  const { data, error } = await supabase
    .from("mood_entries")
    .insert({
      user_id: input.userId,
      mood_label: input.moodLabel,
      mood_score: input.moodScore,
      mood_tags: input.moodTags,
      note: input.note.trim() ? input.note.trim() : null,
    })
    .select()
    .single();
  if (error) throw error;
  return data as MoodEntry;
}
