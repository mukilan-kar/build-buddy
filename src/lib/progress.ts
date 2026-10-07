import { supabase } from "@/integrations/supabase/client";
import type { ConfidenceProgress } from "@/lib/confidence";
import type { CommunicationProgress } from "@/lib/communication";
import type { Goal, GoalCheckin, GoalMilestone } from "@/lib/goals";

/**
 * Loads every record the Progress dashboard needs for the signed-in user.
 * All reads go through the browser client, so Row Level Security limits
 * results to the user's own rows. Nothing here is estimated or invented.
 */
export type ProgressData = {
  moods: { id: string; mood_score: number; mood_label: string; mood_tags: string[]; created_at: string }[];
  journals: { id: string; content: string; created_at: string }[];
  analyses: { id: string; journal_id: string; sentiment: string; emotional_patterns: string[]; created_at: string }[];
  completions: { id: string; activity_id: string; completed_at: string; duration_seconds: number | null }[];
  activities: { id: string; title: string; category: string }[];
  confidence: ConfidenceProgress[];
  confidenceJournal: { id: string; category: string; created_at: string }[];
  confidenceChallenges: { id: string; title: string }[];
  communication: CommunicationProgress[];
  communicationChallenges: { id: string; title: string }[];
  goals: Goal[];
  milestones: GoalMilestone[];
  checkins: GoalCheckin[];
};

export function progressQueryOptions(userId: string | undefined) {
  return {
    queryKey: ["progress-dashboard", userId] as const,
    enabled: Boolean(userId),
    staleTime: 0,
    refetchOnMount: "always" as const,
    queryFn: async (): Promise<ProgressData> => {
      const results = await Promise.all([
        supabase.from("mood_entries").select("id, mood_score, mood_label, mood_tags, created_at").order("created_at", { ascending: true }),
        supabase.from("journal_entries").select("id, content, created_at").order("created_at", { ascending: false }),
        supabase.from("nlp_analysis").select("id, journal_id, sentiment, emotional_patterns, created_at").order("created_at", { ascending: false }),
        supabase.from("activity_completions").select("id, activity_id, completed_at, duration_seconds").order("completed_at", { ascending: false }),
        supabase.from("activities").select("id, title, category"),
        supabase.from("confidence_progress").select("*").order("completed_at", { ascending: false }),
        supabase.from("confidence_journal").select("id, category, created_at").order("created_at", { ascending: false }),
        supabase.from("confidence_challenges").select("id, title"),
        supabase.from("communication_progress").select("*").order("completed_at", { ascending: false }),
        supabase.from("communication_challenges").select("id, title"),
        supabase.from("goals").select("*").order("created_at", { ascending: false }),
        supabase.from("goal_milestones").select("*"),
        supabase.from("goal_checkins").select("*").order("created_at", { ascending: false }),
      ]);
      const failed = results.find((r) => r.error);
      if (failed?.error) throw failed.error;
      const [m, j, a, c, act, cp, cj, cc, comm, commC, g, ms, ci] = results.map((r) => r.data ?? []);
      return {
        moods: m as ProgressData["moods"],
        journals: j as ProgressData["journals"],
        analyses: a as ProgressData["analyses"],
        completions: c as ProgressData["completions"],
        activities: act as ProgressData["activities"],
        confidence: cp as ConfidenceProgress[],
        confidenceJournal: cj as ProgressData["confidenceJournal"],
        confidenceChallenges: cc as ProgressData["confidenceChallenges"],
        communication: comm as CommunicationProgress[],
        communicationChallenges: commC as ProgressData["communicationChallenges"],
        goals: g as Goal[],
        milestones: ms as GoalMilestone[],
        checkins: ci as GoalCheckin[],
      };
    },
  };
}

export type ActivityItem = { id: string; kind: string; title: string; at: string };

export function buildRecentActivity(d: ProgressData, limit = 10): ActivityItem[] {
  const activityTitle = new Map(d.activities.map((a) => [a.id, a.title]));
  const confTitle = new Map(d.confidenceChallenges.map((c) => [c.id, c.title]));
  const commTitle = new Map(d.communicationChallenges.map((c) => [c.id, c.title]));
  const goalTitle = new Map(d.goals.map((g) => [g.id, g.title]));
  const items: ActivityItem[] = [
    ...d.moods.map((x) => ({ id: `m${x.id}`, kind: "Mood", title: `Checked in: ${x.mood_label} (${x.mood_score}/10)`, at: x.created_at })),
    ...d.journals.map((x) => ({ id: `j${x.id}`, kind: "Journal", title: "Wrote a journal entry", at: x.created_at })),
    ...d.completions.map((x) => ({ id: `c${x.id}`, kind: "Calm", title: activityTitle.get(x.activity_id) ?? "Calm activity", at: x.completed_at })),
    ...d.confidence.map((x) => ({ id: `cf${x.id}`, kind: "Confidence", title: confTitle.get(x.challenge_id) ?? "Confidence challenge", at: x.completed_at })),
    ...d.communication.map((x) => ({ id: `cm${x.id}`, kind: "Communication", title: commTitle.get(x.challenge_id) ?? "Communication practice", at: x.completed_at })),
    ...d.goals.map((x) => ({ id: `g${x.id}`, kind: "Goal", title: `Created goal: ${x.title}`, at: x.created_at })),
    ...d.checkins.map((x) => ({ id: `ci${x.id}`, kind: "Goal", title: `Checked in: ${goalTitle.get(x.goal_id) ?? "Personal goal"}`, at: x.created_at })),
    ...d.milestones
      .filter((x) => x.completed && x.completed_at)
      .map((x) => ({ id: `ms${x.id}`, kind: "Goal", title: `Milestone done: ${x.title}${goalTitle.get(x.goal_id) ? ` (${goalTitle.get(x.goal_id)})` : ""}`, at: x.completed_at as string })),
  ];
  return items.sort((a, b) => b.at.localeCompare(a.at)).slice(0, limit);
}

/** Counts actual records per calendar month, anchored to the latest real record. */
export function monthlyCounts(dates: string[], months = 6) {
  if (!dates.length) return [];
  const latest = dates.reduce((a, b) => (new Date(a) > new Date(b) ? a : b));
  const anchor = new Date(latest);
  const end = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const out: { month: string; label: string; count: number }[] = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(end.getFullYear(), end.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${d.getMonth()}`;
    out.push({
      month: key,
      label: d.toLocaleDateString(undefined, { month: "short", year: "2-digit" }),
      count: dates.filter((x) => {
        const date = new Date(x);
        return `${date.getFullYear()}-${date.getMonth()}` === key;
      }).length,
    });
  }
  return out;
}

export function formatWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}
