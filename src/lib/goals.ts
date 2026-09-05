import { supabase } from "@/integrations/supabase/client";

export const GOAL_CATEGORIES = [
  "Emotional Health",
  "Confidence",
  "Communication",
  "Habits",
  "Other",
] as const;

export type GoalCategory = (typeof GOAL_CATEGORIES)[number];

export type Goal = {
  id: string;
  user_id: string;
  title: string;
  description: string;
  category: string;
  due_date: string | null;
  status: string;
  created_at: string;
  updated_at: string;
};

export type GoalMilestone = {
  id: string;
  goal_id: string;
  user_id: string;
  title: string;
  completed: boolean;
  completed_at: string | null;
  sort_order: number;
  created_at: string;
};

export type GoalCheckin = {
  id: string;
  goal_id: string;
  user_id: string;
  note: string;
  progress_value: number | null;
  created_at: string;
};

export function goalsQueryOptions(userId: string | undefined) {
  return {
    queryKey: ["goals", userId] as const,
    enabled: Boolean(userId),
    queryFn: async (): Promise<Goal[]> => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("goals")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as Goal[];
    },
  };
}

export function goalQueryOptions(goalId: string, userId: string | undefined) {
  return {
    queryKey: ["goal", goalId, userId] as const,
    enabled: Boolean(userId),
    queryFn: async (): Promise<Goal | null> => {
      const { data, error } = await supabase
        .from("goals")
        .select("*")
        .eq("id", goalId)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as Goal | null;
    },
  };
}

export function allMilestonesQueryOptions(userId: string | undefined) {
  return {
    queryKey: ["goal-milestones", userId] as const,
    enabled: Boolean(userId),
    queryFn: async (): Promise<GoalMilestone[]> => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("goal_milestones")
        .select("*")
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return (data ?? []) as GoalMilestone[];
    },
  };
}

export function milestonesQueryOptions(goalId: string, userId: string | undefined) {
  return {
    queryKey: ["goal-milestones", goalId, userId] as const,
    enabled: Boolean(userId),
    queryFn: async (): Promise<GoalMilestone[]> => {
      const { data, error } = await supabase
        .from("goal_milestones")
        .select("*")
        .eq("goal_id", goalId)
        .order("sort_order", { ascending: true });
      if (error) throw error;
      return (data ?? []) as GoalMilestone[];
    },
  };
}

export function checkinsQueryOptions(goalId: string, userId: string | undefined) {
  return {
    queryKey: ["goal-checkins", goalId, userId] as const,
    enabled: Boolean(userId),
    queryFn: async (): Promise<GoalCheckin[]> => {
      const { data, error } = await supabase
        .from("goal_checkins")
        .select("*")
        .eq("goal_id", goalId)
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as GoalCheckin[];
    },
  };
}

export async function createGoal(
  userId: string,
  input: {
    title: string;
    description: string;
    category: string;
    due_date: string | null;
    milestones: string[];
  },
) {
  const { data, error } = await supabase
    .from("goals")
    .insert({
      user_id: userId,
      title: input.title.trim(),
      description: input.description.trim(),
      category: input.category,
      due_date: input.due_date,
    })
    .select()
    .single();
  if (error) throw error;

  const milestones = input.milestones.map((t) => t.trim()).filter(Boolean);
  if (milestones.length) {
    const { error: msError } = await supabase.from("goal_milestones").insert(
      milestones.map((title, index) => ({
        goal_id: data.id,
        user_id: userId,
        title,
        sort_order: index,
      })),
    );
    if (msError) throw msError;
  }

  return data as Goal;
}

export async function updateGoal(
  id: string,
  patch: Partial<Pick<Goal, "title" | "description" | "category" | "due_date" | "status">>,
) {
  const { error } = await supabase.from("goals").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteGoal(id: string) {
  const { error } = await supabase.from("goals").delete().eq("id", id);
  if (error) throw error;
}

export async function addMilestone(
  userId: string,
  goalId: string,
  title: string,
  sortOrder: number,
) {
  const { error } = await supabase.from("goal_milestones").insert({
    goal_id: goalId,
    user_id: userId,
    title: title.trim(),
    sort_order: sortOrder,
  });
  if (error) throw error;
}

export async function updateMilestone(
  id: string,
  patch: { title?: string; completed?: boolean },
) {
  const payload: { title?: string; completed?: boolean; completed_at?: string | null } = {
    ...patch,
  };
  if (patch.completed !== undefined) {
    payload.completed_at = patch.completed ? new Date().toISOString() : null;
  }
  const { error } = await supabase.from("goal_milestones").update(payload).eq("id", id);
  if (error) throw error;
}

export async function deleteMilestone(id: string) {
  const { error } = await supabase.from("goal_milestones").delete().eq("id", id);
  if (error) throw error;
}

export async function addCheckin(
  userId: string,
  goalId: string,
  note: string,
  progressValue: number | null,
) {
  const { error } = await supabase.from("goal_checkins").insert({
    goal_id: goalId,
    user_id: userId,
    note: note.trim(),
    progress_value: progressValue,
  });
  if (error) throw error;
}

export async function deleteCheckin(id: string) {
  const { error } = await supabase.from("goal_checkins").delete().eq("id", id);
  if (error) throw error;
}

/**
 * Progress is derived from real stored data only:
 * milestone completion when milestones exist, otherwise the latest check-in value.
 */
export function calcGoalProgress(
  goal: Goal,
  milestones: GoalMilestone[],
  latestCheckinValue?: number | null,
): { percent: number; done: number; total: number; source: "milestones" | "checkin" | "none" } {
  if (goal.status === "completed") {
    return {
      percent: 100,
      done: milestones.filter((m) => m.completed).length,
      total: milestones.length,
      source: milestones.length ? "milestones" : "none",
    };
  }
  if (milestones.length) {
    const done = milestones.filter((m) => m.completed).length;
    return {
      percent: Math.round((done / milestones.length) * 100),
      done,
      total: milestones.length,
      source: "milestones",
    };
  }
  if (latestCheckinValue !== null && latestCheckinValue !== undefined) {
    return {
      percent: Math.max(0, Math.min(100, latestCheckinValue)),
      done: 0,
      total: 0,
      source: "checkin",
    };
  }
  return { percent: 0, done: 0, total: 0, source: "none" };
}

export function formatDueDate(due: string | null) {
  if (!due) return "No due date";
  return new Date(`${due}T00:00:00`).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
