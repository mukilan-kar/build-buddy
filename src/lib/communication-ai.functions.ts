import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type Feedback = {
  strengths: string[];
  improvements: string[];
  suggestion: string;
  alternative_response: string;
  skill_score: number;
};

const SYSTEM_PROMPT = `You are MindLift's supportive communication-skills coach for students and young adults.
You read a practice scenario and the learner's written response, then give short, practical, educational feedback.
Rules:
- Never diagnose or comment on mental health conditions. This is communication skill practice only.
- Be warm, specific and encouraging. Name what worked before what could improve.
- Keep every field short and plain-spoken.
- skill_score is 1-10 for how effectively the response communicates in this scenario.`;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    strengths: { type: "array", items: { type: "string" } },
    improvements: { type: "array", items: { type: "string" } },
    suggestion: { type: "string" },
    alternative_response: { type: "string" },
    skill_score: { type: "integer", minimum: 1, maximum: 10 },
  },
  required: ["strengths", "improvements", "suggestion", "alternative_response", "skill_score"],
} as const;

export const evaluateCommunicationResponse = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { challengeId: string; response: string }) => {
    if (!input?.challengeId || typeof input.challengeId !== "string") {
      throw new Error("A scenario is required.");
    }
    if (!input?.response || input.response.trim().length < 2) {
      throw new Error("A written response is required.");
    }
    return { challengeId: input.challengeId, response: input.response.trim().slice(0, 4000) };
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: challenge, error: challengeError } = await supabase
      .from("communication_challenges")
      .select("id, title, scenario, description, category")
      .eq("id", data.challengeId)
      .maybeSingle();

    if (challengeError || !challenge) {
      return { ok: false as const, reason: "not_found" as const };
    }

    const saveResponse = async (
      feedback: Feedback | null,
    ): Promise<{ id: string } | null> => {
      const { data: saved, error } = await supabase
        .from("communication_progress")
        .insert({
          user_id: userId,
          challenge_id: challenge.id,
          category: challenge.category,
          response: data.response,
          ai_feedback: feedback as unknown as never,
          skill_score: feedback?.skill_score ?? null,
        })
        .select("id")
        .single();
      if (error) {
        console.error("[MindLift] Saving communication practice failed", error);
        return null;
      }
      return saved as { id: string };
    };

    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) {
      console.error("[MindLift] Missing LOVABLE_API_KEY");
      await saveResponse(null);
      return { ok: false as const, reason: "unavailable" as const, saved: true };
    }

    let parsed: Feedback;
    try {
      const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: "google/gemini-3.7-flash",
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            {
              role: "user",
              content: `Skill focus: ${challenge.category}\nScenario: ${challenge.scenario ?? challenge.description}\n\nLearner's response:\n${data.response}\n\nGive the coaching feedback.`,
            },
          ],
          response_format: {
            type: "json_schema",
            json_schema: { name: "mindlift_comm_feedback", strict: true, schema: SCHEMA },
          },
        }),
      });

      if (!response.ok) {
        const status = response.status;
        console.error("[MindLift] AI gateway error", status, await response.text());
        await saveResponse(null);
        if (status === 429) return { ok: false as const, reason: "busy" as const, saved: true };
        if (status === 402 || status === 403) {
          return { ok: false as const, reason: "unavailable" as const, saved: true };
        }
        return { ok: false as const, reason: "failed" as const, saved: true };
      }

      const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const raw = payload.choices?.[0]?.message?.content;
      if (!raw) {
        await saveResponse(null);
        return { ok: false as const, reason: "empty" as const, saved: true };
      }
      parsed = JSON.parse(raw) as Feedback;
      if (!parsed?.suggestion || !parsed.alternative_response || !parsed.skill_score) {
        await saveResponse(null);
        return { ok: false as const, reason: "invalid" as const, saved: true };
      }
    } catch (error) {
      console.error("[MindLift] Communication feedback failed", error);
      await saveResponse(null);
      return { ok: false as const, reason: "failed" as const, saved: true };
    }

    const feedback: Feedback = {
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths.slice(0, 4) : [],
      improvements: Array.isArray(parsed.improvements) ? parsed.improvements.slice(0, 4) : [],
      suggestion: parsed.suggestion,
      alternative_response: parsed.alternative_response,
      skill_score: Math.min(10, Math.max(1, Math.round(parsed.skill_score))),
    };

    const saved = await saveResponse(feedback);
    if (!saved) return { ok: false as const, reason: "failed" as const, saved: false };

    return { ok: true as const, feedback };
  });
