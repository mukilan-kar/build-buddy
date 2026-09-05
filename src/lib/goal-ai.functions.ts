import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type RefinedGoal = {
  title: string;
  description: string;
  milestones: string[];
};

const SYSTEM_PROMPT = `You are MindLift's supportive goal coach for students and young adults.
You turn a vague personal wellbeing or self-improvement goal into a clear SMART-style goal
(Specific, Measurable, Achievable, Relevant, Time-bound).
Rules:
- Never diagnose. Never mention any mental illness, disorder or clinical condition.
- Never give medical or psychological advice. This is everyday self-improvement coaching only.
- Keep the title short (max 90 characters) and action-oriented.
- The description should be 1-3 warm, encouraging sentences describing what success looks like and a realistic timeframe.
- Suggest 3 small, concrete milestones the person can actually do.`;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    title: { type: "string" },
    description: { type: "string" },
    milestones: { type: "array", items: { type: "string" } },
  },
  required: ["title", "description", "milestones"],
} as const;

export const refineGoalWithAi = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { title: string; description?: string; category?: string }) => {
    if (!input?.title || typeof input.title !== "string" || !input.title.trim()) {
      throw new Error("A goal title is required.");
    }
    return {
      title: input.title.trim().slice(0, 300),
      description: (input.description ?? "").trim().slice(0, 1500),
      category: (input.category ?? "Other").slice(0, 60),
    };
  })
  .handler(async ({ data }) => {
    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) {
      console.error("[MindLift] Missing LOVABLE_API_KEY");
      return { ok: false as const, reason: "unavailable" as const };
    }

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
              content: `Category: ${data.category}\nGoal: ${data.title}\nNotes: ${
                data.description || "(none)"
              }\n\nReturn the refined SMART-style goal.`,
            },
          ],
          response_format: {
            type: "json_schema",
            json_schema: { name: "mindlift_smart_goal", strict: true, schema: SCHEMA },
          },
        }),
      });

      if (!response.ok) {
        const status = response.status;
        console.error("[MindLift] Goal AI gateway error", status, await response.text());
        if (status === 429) return { ok: false as const, reason: "busy" as const };
        if (status === 402 || status === 403)
          return { ok: false as const, reason: "unavailable" as const };
        return { ok: false as const, reason: "failed" as const };
      }

      const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const raw = payload.choices?.[0]?.message?.content;
      if (!raw) return { ok: false as const, reason: "empty" as const };

      const parsed = JSON.parse(raw) as RefinedGoal;
      if (!parsed?.title || !parsed.description) {
        return { ok: false as const, reason: "invalid" as const };
      }

      return {
        ok: true as const,
        suggestion: {
          title: parsed.title.slice(0, 120),
          description: parsed.description.slice(0, 600),
          milestones: (Array.isArray(parsed.milestones) ? parsed.milestones : [])
            .filter((m) => typeof m === "string" && m.trim())
            .slice(0, 5)
            .map((m) => m.trim().slice(0, 120)),
        },
      };
    } catch (error) {
      console.error("[MindLift] Goal refinement failed", error);
      return { ok: false as const, reason: "failed" as const };
    }
  });
