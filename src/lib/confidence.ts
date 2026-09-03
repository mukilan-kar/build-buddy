import { supabase } from "@/integrations/supabase/client";

export type ConfidenceChallenge = {
  id: string;
  title: string;
  description: string;
  difficulty: string;
  sort_order: number;
  created_at: string;
};

export type ConfidenceProgress = {
  id: string;
  user_id: string;
  challenge_id: string;
  completed: boolean;
  completed_on: string;
  completed_at: string;
};

export type ConfidenceJournalEntry = {
  id: string;
  user_id: string;
  category: string;
  content: string;
  created_at: string;
  updated_at: string;
};

export type Affirmation = {
  id: string;
  category: string;
  text: string;
  created_at: string;
};

export type AffirmationFavorite = {
  id: string;
  affirmation_id: string | null;
  custom_text: string | null;
  created_at: string;
};

export const CONFIDENCE_JOURNAL_CATEGORIES = [
  "Daily achievement",
  "Proud moment",
  "Strength I used",
  "Challenge I overcame",
  "Positive experience",
] as const;

export const AFFIRMATION_CATEGORIES = [
  "Self-Worth",
  "Achievement",
  "Resilience",
  "Social Confidence",
] as const;

export function todayKey(date = new Date()) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 10);
}

/** Deterministic "challenge of the day" so it stays stable all day. */
export function pickDailyChallenge<T>(items: T[], key = todayKey()): T | undefined {
  if (items.length === 0) return undefined;
  let hash = 0;
  for (let i = 0; i < key.length; i += 1) hash = (hash * 31 + key.charCodeAt(i)) % 100000;
  return items[hash % items.length];
}

export const confidenceChallengesQueryOptions = {
  queryKey: ["confidence", "challenges"] as const,
  queryFn: async (): Promise<ConfidenceChallenge[]> => {
    const { data, error } = await supabase
      .from("confidence_challenges")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw error;
    return (data ?? []) as ConfidenceChallenge[];
  },
};

export function confidenceProgressQueryOptions(userId: string | undefined) {
  return {
    queryKey: ["confidence", "progress", userId] as const,
    enabled: Boolean(userId),
    queryFn: async (): Promise<ConfidenceProgress[]> => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("confidence_progress")
        .select("*")
        .order("completed_on", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ConfidenceProgress[];
    },
  };
}

export function confidenceJournalQueryOptions(userId: string | undefined) {
  return {
    queryKey: ["confidence", "journal", userId] as const,
    enabled: Boolean(userId),
    queryFn: async (): Promise<ConfidenceJournalEntry[]> => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("confidence_journal")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as ConfidenceJournalEntry[];
    },
  };
}

export const affirmationsQueryOptions = {
  queryKey: ["confidence", "affirmations"] as const,
  queryFn: async (): Promise<Affirmation[]> => {
    const { data, error } = await supabase.from("affirmations").select("*");
    if (error) throw error;
    return (data ?? []) as Affirmation[];
  },
};

export function affirmationFavoritesQueryOptions(userId: string | undefined) {
  return {
    queryKey: ["confidence", "favorites", userId] as const,
    enabled: Boolean(userId),
    queryFn: async (): Promise<AffirmationFavorite[]> => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("affirmation_favorites")
        .select("id, affirmation_id, custom_text, created_at")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as AffirmationFavorite[];
    },
  };
}

export async function completeConfidenceChallenge(userId: string, challengeId: string) {
  const { error } = await supabase.from("confidence_progress").insert({
    user_id: userId,
    challenge_id: challengeId,
    completed: true,
    completed_on: todayKey(),
  });
  if (error && error.code !== "23505") throw error;
}

export async function undoConfidenceChallenge(id: string) {
  const { error } = await supabase.from("confidence_progress").delete().eq("id", id);
  if (error) throw error;
}

export async function createConfidenceEntry(input: {
  userId: string;
  content: string;
  category: string;
}) {
  const { data, error } = await supabase
    .from("confidence_journal")
    .insert({
      user_id: input.userId,
      content: input.content.trim(),
      category: input.category,
    })
    .select()
    .single();
  if (error) throw error;
  return data as ConfidenceJournalEntry;
}

export async function updateConfidenceEntry(
  id: string,
  patch: { content?: string; category?: string },
) {
  const { error } = await supabase.from("confidence_journal").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteConfidenceEntry(id: string) {
  const { error } = await supabase.from("confidence_journal").delete().eq("id", id);
  if (error) throw error;
}

export async function toggleAffirmationFavorite(input: {
  userId: string;
  affirmationId: string;
  existingId?: string;
}) {
  if (input.existingId) {
    const { error } = await supabase
      .from("affirmation_favorites")
      .delete()
      .eq("id", input.existingId);
    if (error) throw error;
    return false;
  }
  const { error } = await supabase
    .from("affirmation_favorites")
    .insert({ user_id: input.userId, affirmation_id: input.affirmationId });
  if (error && error.code !== "23505") throw error;
  return true;
}

export type ConfidenceStats = {
  total: number;
  currentStreak: number;
  bestStreak: number;
  days: string[];
};

/** Streaks are calculated purely from stored completion dates. */
export function calcConfidenceStats(progress: ConfidenceProgress[]): ConfidenceStats {
  const days = Array.from(new Set(progress.map((p) => p.completed_on))).sort();
  let best = 0;
  let run = 0;
  let previous: Date | null = null;
  for (const day of days) {
    const current = new Date(`${day}T00:00:00`);
    if (previous && (current.getTime() - previous.getTime()) / 86400000 === 1) run += 1;
    else run = 1;
    best = Math.max(best, run);
    previous = current;
  }

  let currentStreak = 0;
  const today = todayKey();
  const yesterday = todayKey(new Date(Date.now() - 86400000));
  const last = days[days.length - 1];
  if (last === today || last === yesterday) {
    currentStreak = 1;
    for (let i = days.length - 1; i > 0; i -= 1) {
      const a = new Date(`${days[i]}T00:00:00`).getTime();
      const b = new Date(`${days[i - 1]}T00:00:00`).getTime();
      if ((a - b) / 86400000 === 1) currentStreak += 1;
      else break;
    }
  }

  return { total: progress.length, currentStreak, bestStreak: best, days };
}

export type Badge = { name: string; description: string; earned: boolean };

export function confidenceBadges(stats: ConfidenceStats): Badge[] {
  return [
    {
      name: "First Step",
      description: "Complete your first challenge",
      earned: stats.total >= 1,
    },
    {
      name: "3-Day Confidence",
      description: "Three days in a row",
      earned: stats.bestStreak >= 3,
    },
    {
      name: "7-Day Confidence",
      description: "Seven days in a row",
      earned: stats.bestStreak >= 7,
    },
    {
      name: "Challenge Champion",
      description: "Complete 15 challenges",
      earned: stats.total >= 15,
    },
  ];
}
