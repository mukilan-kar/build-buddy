import { supabase } from "@/integrations/supabase/client";

export type Activity = {
  id: string;
  slug: string;
  title: string;
  category: string;
  description: string;
  duration_seconds: number;
  intensity: string;
  instructions: string[];
  sort_order: number;
  created_at: string;
};

export type BreathPhase = { label: string; seconds: number; scale: "in" | "hold" | "out" };

/** Breathing patterns keyed by activity slug. */
export const BREATHING_PATTERNS: Record<string, BreathPhase[]> = {
  "box-breathing": [
    { label: "Inhale", seconds: 4, scale: "in" },
    { label: "Hold", seconds: 4, scale: "hold" },
    { label: "Exhale", seconds: 4, scale: "out" },
    { label: "Hold", seconds: 4, scale: "hold" },
  ],
  "478-breathing": [
    { label: "Inhale", seconds: 4, scale: "in" },
    { label: "Hold", seconds: 7, scale: "hold" },
    { label: "Exhale", seconds: 8, scale: "out" },
  ],
  "deep-belly-breathing": [
    { label: "Inhale", seconds: 5, scale: "in" },
    { label: "Hold", seconds: 2, scale: "hold" },
    { label: "Slow exhale", seconds: 6, scale: "out" },
  ],
};

export function isBreathing(activity: Activity) {
  return Boolean(BREATHING_PATTERNS[activity.slug]);
}

export function formatDuration(seconds: number) {
  const mins = Math.round(seconds / 60);
  return `${mins} min`;
}

export function formatClock(seconds: number) {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export const activitiesQueryOptions = {
  queryKey: ["activities"] as const,
  queryFn: async (): Promise<Activity[]> => {
    const { data, error } = await supabase
      .from("activities")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw error;
    return (data ?? []) as Activity[];
  },
};

export function activityBySlugQueryOptions(slug: string) {
  return {
    queryKey: ["activities", slug] as const,
    queryFn: async (): Promise<Activity | null> => {
      const { data, error } = await supabase
        .from("activities")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();
      if (error) throw error;
      return (data as Activity | null) ?? null;
    },
  };
}

export type ActivityCompletion = {
  id: string;
  activity_id: string;
  before_mood: number | null;
  after_mood: number | null;
  duration_seconds: number | null;
  completed_at: string;
};

export function completionsQueryOptions(userId: string | undefined) {
  return {
    queryKey: ["activity-completions", userId] as const,
    enabled: Boolean(userId),
    queryFn: async (): Promise<ActivityCompletion[]> => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("activity_completions")
        .select("id, activity_id, before_mood, after_mood, duration_seconds, completed_at")
        .order("completed_at", { ascending: false })
        .limit(20);
      if (error) throw error;
      return (data ?? []) as ActivityCompletion[];
    },
  };
}

export async function saveActivityCompletion(input: {
  userId: string;
  activityId: string;
  beforeMood: number | null;
  afterMood: number | null;
  durationSeconds: number;
}) {
  const { error } = await supabase.from("activity_completions").insert({
    user_id: input.userId,
    activity_id: input.activityId,
    before_mood: input.beforeMood,
    after_mood: input.afterMood,
    duration_seconds: input.durationSeconds,
  });
  if (error) throw error;
}
