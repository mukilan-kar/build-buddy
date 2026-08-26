import { supabase } from "@/integrations/supabase/client";

export type JournalEntry = {
  id: string;
  user_id: string;
  prompt: string | null;
  content: string;
  created_at: string;
  updated_at: string;
};

export type NlpAnalysis = {
  id: string;
  journal_id: string;
  sentiment: string;
  emotional_patterns: string[];
  supportive_observation: string;
  recommendation: string;
  affirmation: string;
  created_at: string;
};

export const JOURNAL_PROMPTS = [
  "What is on your mind today?",
  "What made you feel good today?",
  "What has been difficult today?",
  "What is one thing you want to improve?",
] as const;

export const FALLBACK_SUGGESTION =
  "We couldn't complete the AI reflection right now, but your entry is safely saved. A gentle idea: take three slow breaths, drink some water, and give yourself credit for putting your thoughts into words today.";

export function journalListQueryOptions(userId: string | undefined) {
  return {
    queryKey: ["journal", "list", userId] as const,
    enabled: Boolean(userId),
    queryFn: async (): Promise<Array<JournalEntry & { nlp_analysis: NlpAnalysis[] }>> => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("journal_entries")
        .select("*, nlp_analysis(*)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Array<JournalEntry & { nlp_analysis: NlpAnalysis[] }>;
    },
  };
}

export function journalEntryQueryOptions(id: string) {
  return {
    queryKey: ["journal", "entry", id] as const,
    queryFn: async (): Promise<(JournalEntry & { nlp_analysis: NlpAnalysis[] }) | null> => {
      const { data, error } = await supabase
        .from("journal_entries")
        .select("*, nlp_analysis(*)")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return data as (JournalEntry & { nlp_analysis: NlpAnalysis[] }) | null;
    },
  };
}

export async function saveJournalEntry(input: {
  userId: string;
  content: string;
  prompt: string | null;
}) {
  const { data, error } = await supabase
    .from("journal_entries")
    .insert({
      user_id: input.userId,
      content: input.content.trim(),
      prompt: input.prompt,
    })
    .select()
    .single();
  if (error) throw error;
  return data as JournalEntry;
}

export async function deleteJournalEntry(id: string) {
  const { error } = await supabase.from("journal_entries").delete().eq("id", id);
  if (error) throw error;
}
