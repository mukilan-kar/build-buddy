import { supabase } from "@/integrations/supabase/client";

export const COMMUNICATION_CATEGORIES = [
  "Active Listening",
  "Assertiveness",
  "Empathy",
  "Conflict Resolution",
  "Public Speaking",
] as const;

export type CommunicationCategory = (typeof COMMUNICATION_CATEGORIES)[number];

export type CommunicationChallenge = {
  id: string;
  title: string;
  scenario: string | null;
  description: string;
  category: string;
  difficulty: string;
  kind: string;
  sort_order: number;
  created_at: string;
};

export type CommunicationFeedback = {
  strengths: string[];
  improvements: string[];
  suggestion: string;
  alternative_response: string;
  skill_score: number;
  source?: "ai" | "fallback";
};

export type CommunicationProgress = {
  id: string;
  user_id: string;
  challenge_id: string;
  category: string;
  response: string | null;
  ai_feedback: CommunicationFeedback | null;
  skill_score: number | null;
  completed_at: string;
};

export const FALLBACK_COMMUNICATION_FEEDBACK: CommunicationFeedback = {
  strengths: ["You took the time to think through your response and put it into words."],
  improvements: [
    "When you revisit this, try naming how you feel and what you need in one clear sentence.",
  ],
  suggestion:
    "A simple structure helps: acknowledge the other person, state your view calmly, then suggest a next step.",
  alternative_response:
    "\"I hear what you're saying. I'd like to finish my point, and then I'd really like to hear yours.\"",
  skill_score: 0,
  source: "fallback",
};

export const communicationChallengesQueryOptions = {
  queryKey: ["communication", "challenges"] as const,
  queryFn: async (): Promise<CommunicationChallenge[]> => {
    const { data, error } = await supabase
      .from("communication_challenges")
      .select("*")
      .order("sort_order", { ascending: true });
    if (error) throw error;
    return (data ?? []) as CommunicationChallenge[];
  },
};

export function communicationChallengeQueryOptions(id: string) {
  return {
    queryKey: ["communication", "challenge", id] as const,
    queryFn: async (): Promise<CommunicationChallenge | null> => {
      const { data, error } = await supabase
        .from("communication_challenges")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      if (error) throw error;
      return (data ?? null) as CommunicationChallenge | null;
    },
  };
}

export function communicationProgressQueryOptions(userId: string | undefined) {
  return {
    queryKey: ["communication", "progress", userId] as const,
    enabled: Boolean(userId),
    queryFn: async (): Promise<CommunicationProgress[]> => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("communication_progress")
        .select("*")
        .order("completed_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as unknown as CommunicationProgress[];
    },
  };
}

export async function completeCommunicationChallenge(input: {
  userId: string;
  challengeId: string;
  category: string;
}) {
  const { error } = await supabase.from("communication_progress").insert({
    user_id: input.userId,
    challenge_id: input.challengeId,
    category: input.category,
  });
  if (error) throw error;
}

/** Saves a scenario response locally (used when AI feedback is unavailable). */
export async function saveScenarioResponse(input: {
  userId: string;
  challengeId: string;
  category: string;
  response: string;
  feedback: CommunicationFeedback | null;
  skillScore: number | null;
}) {
  const { data, error } = await supabase
    .from("communication_progress")
    .insert({
      user_id: input.userId,
      challenge_id: input.challengeId,
      category: input.category,
      response: input.response,
      ai_feedback: input.feedback as unknown as never,
      skill_score: input.skillScore,
    })
    .select()
    .single();
  if (error) throw error;
  return data as unknown as CommunicationProgress;
}

export type SkillSummary = {
  category: string;
  practices: number;
  challenges: number;
  averageScore: number | null;
  trend: "up" | "down" | "steady" | null;
};

export function summariseSkills(progress: CommunicationProgress[]): SkillSummary[] {
  return COMMUNICATION_CATEGORIES.map((category) => {
    const rows = progress.filter((p) => p.category === category);
    const scored = rows
      .filter((r) => typeof r.skill_score === "number" && r.skill_score !== null)
      .sort((a, b) => a.completed_at.localeCompare(b.completed_at));
    const scores = scored.map((r) => r.skill_score as number);
    const average = scores.length
      ? Math.round((scores.reduce((sum, s) => sum + s, 0) / scores.length) * 10) / 10
      : null;

    let trend: SkillSummary["trend"] = null;
    if (scores.length >= 3) {
      const half = Math.floor(scores.length / 2);
      const older = scores.slice(0, half);
      const recent = scores.slice(half);
      const avg = (list: number[]) => list.reduce((s, n) => s + n, 0) / list.length;
      const delta = avg(recent) - avg(older);
      trend = delta > 0.5 ? "up" : delta < -0.5 ? "down" : "steady";
    }

    return {
      category,
      practices: scored.length,
      challenges: rows.length - scored.length,
      averageScore: average,
      trend,
    };
  });
}
