import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

type AnalysisResult = {
  sentiment: string;
  emotional_patterns: string[];
  supportive_observation: string;
  recommendation: string;
  affirmation: string;
};

const SYSTEM_PROMPT = `You are MindLift's supportive wellness reflection assistant for students and young adults.
You read a private journal entry and return a gentle, non-clinical wellness reflection.
Rules:
- Never diagnose. Never mention depression, anxiety disorders, or any mental illness or clinical condition.
- Never give medical advice. This is general wellbeing reflection only.
- Use warm, non-judgmental, encouraging language. Keep it short and human.
- If the entry suggests serious distress, gently encourage talking to a trusted person or a qualified professional.`;

const SCHEMA = {
  type: "object",
  additionalProperties: false,
  properties: {
    sentiment: { type: "string", enum: ["Positive", "Neutral", "Negative", "Mixed"] },
    emotional_patterns: {
      type: "array",
      items: {
        type: "string",
        enum: [
          "Stress",
          "Worry",
          "Frustration",
          "Calmness",
          "Motivation",
          "Confidence",
          "Sadness",
          "Overwhelm",
        ],
      },
    },
    supportive_observation: { type: "string" },
    recommendation: { type: "string" },
    affirmation: { type: "string" },
  },
  required: [
    "sentiment",
    "emotional_patterns",
    "supportive_observation",
    "recommendation",
    "affirmation",
  ],
} as const;

export const analyzeJournalEntry = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { journalId: string }) => {
    if (!input?.journalId || typeof input.journalId !== "string") {
      throw new Error("A journal entry is required.");
    }
    return input;
  })
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: entry, error: entryError } = await supabase
      .from("journal_entries")
      .select("id, content")
      .eq("id", data.journalId)
      .maybeSingle();

    if (entryError || !entry) {
      return { ok: false as const, reason: "not_found" as const };
    }

    const apiKey = process.env["LOVABLE_API_KEY"];
    if (!apiKey) {
      console.error("[MindLift] Missing LOVABLE_API_KEY");
      return { ok: false as const, reason: "unavailable" as const };
    }

    let parsed: AnalysisResult;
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
              content: `Journal entry:\n\n${entry.content}\n\nReturn the wellness reflection.`,
            },
          ],
          response_format: {
            type: "json_schema",
            json_schema: { name: "mindlift_insight", strict: true, schema: SCHEMA },
          },
        }),
      });

      if (!response.ok) {
        const status = response.status;
        console.error("[MindLift] AI gateway error", status, await response.text());
        if (status === 429) return { ok: false as const, reason: "busy" as const };
        if (status === 402 || status === 403) return { ok: false as const, reason: "unavailable" as const };
        return { ok: false as const, reason: "failed" as const };
      }

      const payload = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const raw = payload.choices?.[0]?.message?.content;
      if (!raw) return { ok: false as const, reason: "empty" as const };
      parsed = JSON.parse(raw) as AnalysisResult;
      if (
        !parsed?.sentiment ||
        !parsed.supportive_observation ||
        !parsed.recommendation ||
        !parsed.affirmation
      ) {
        return { ok: false as const, reason: "invalid" as const };
      }
    } catch (error) {
      console.error("[MindLift] AI analysis failed", error);
      return { ok: false as const, reason: "failed" as const };
    }

    const record = {
      journal_id: entry.id,
      user_id: userId,
      sentiment: parsed.sentiment,
      emotional_patterns: Array.isArray(parsed.emotional_patterns)
        ? parsed.emotional_patterns.slice(0, 6)
        : [],
      supportive_observation: parsed.supportive_observation,
      recommendation: parsed.recommendation,
      affirmation: parsed.affirmation,
    };

    const { data: saved, error: saveError } = await supabase
      .from("nlp_analysis")
      .upsert(record, { onConflict: "journal_id" })
      .select()
      .single();

    if (saveError) {
      console.error("[MindLift] Saving insight failed", saveError);
      return { ok: false as const, reason: "failed" as const };
    }

    return { ok: true as const, analysis: saved };
  });
