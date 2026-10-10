import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { ArrowLeft, Loader2, Sparkles, ThumbsUp } from "lucide-react";
import { AppShell } from "@/components/mindlift/AppShell";
import { SectionCard } from "@/components/mindlift/SectionCard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import {
  FALLBACK_COMMUNICATION_FEEDBACK,
  communicationChallengeQueryOptions,
  type CommunicationFeedback,
} from "@/lib/communication";
import { evaluateCommunicationResponse } from "@/lib/communication-ai.functions";

export const Route = createFileRoute("/_authenticated/grow/communication/$challengeId")({
  head: () => ({
    meta: [
      { title: "Practice scenario — MindLift" },
      {
        name: "description",
        content: "Write how you would respond and get supportive communication feedback.",
      },
      { property: "og:title", content: "Practice scenario — MindLift" },
      { property: "og:description", content: "Practice a real conversation, safely." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ScenarioPage,
});

function ScenarioPage() {
  const { challengeId } = Route.useParams();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const evaluate = useServerFn(evaluateCommunicationResponse);

  const { data: challenge, isLoading, isError } = useQuery(
    communicationChallengeQueryOptions(challengeId),
  );
  const [response, setResponse] = useState("");
  const [feedback, setFeedback] = useState<CommunicationFeedback | null>(null);
  const [fallback, setFallback] = useState<string | null>(null);

  const submit = useMutation({
    mutationFn: async () => evaluate({ data: { challengeId, response } }),
    onSuccess: async (result) => {
      await queryClient.invalidateQueries({ queryKey: ["communication"] });
      if (result.ok) {
        setFeedback({ ...result.feedback, source: "ai" });
        setFallback(null);
        toast.success("Feedback ready");
        return;
      }
      setFeedback(FALLBACK_COMMUNICATION_FEEDBACK);
      setFallback(
        result.reason === "busy"
          ? "Our coach is busy right now — your response is saved. You can try again in a moment."
          : "We couldn't reach the AI coach, but your response is saved. Here's some general guidance in the meantime.",
      );
    },
    onError: () =>
      toast.error("We couldn't send your response. Please check your connection and try again."),
  });

  if (isLoading) {
    return (
      <AppShell title="Practice" subtitle="Loading scenario">
        <SectionCard>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Loading…
          </p>
        </SectionCard>
      </AppShell>
    );
  }

  if (isError || !challenge) {
    return (
      <AppShell title="Practice" subtitle="Scenario not found">
        <SectionCard>
          <p className="text-sm text-muted-foreground">
            We couldn&apos;t open this scenario. Please go back and try another one.
          </p>
          <Link
            to="/grow/communication"
            className="mt-3 inline-flex items-center gap-1 text-sm font-semibold text-primary"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Back to Communication
          </Link>
        </SectionCard>
      </AppShell>
    );
  }

  return (
    <AppShell title={challenge.title} subtitle={`${challenge.category} · ${challenge.difficulty}`}>
      <div className="space-y-5">
        <Link
          to="/grow/communication"
          className="inline-flex items-center gap-1 text-sm font-semibold text-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back
        </Link>

        <SectionCard>
          <h2 className="font-heading text-base font-bold text-foreground">The situation</h2>
          <p className="mt-2 text-sm leading-relaxed text-foreground">
            {challenge.scenario ?? challenge.description}
          </p>
        </SectionCard>

        <SectionCard>
          <h2 className="font-heading text-base font-bold text-foreground">Your response</h2>
          <Textarea
            value={response}
            onChange={(e) => setResponse(e.target.value)}
            rows={5}
            aria-label="Your response"
            placeholder="Write what you would say…"
            className="mt-3 resize-none rounded-2xl text-base"
          />
          <Button
            onClick={() => submit.mutate()}
            disabled={!user || response.trim().length < 2 || submit.isPending}
            className="mt-3 h-12 w-full rounded-2xl bg-gradient-primary font-heading text-sm font-bold"
          >
            {submit.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                Reviewing your response…
              </>
            ) : (
              "Submit response"
            )}
          </Button>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            Supportive skill practice — not clinical or professional advice.
          </p>
        </SectionCard>

        {feedback ? (
          <SectionCard>
            <div className="flex items-center justify-between gap-3">
              <h2 className="flex items-center gap-2 font-heading text-base font-bold text-foreground">
                <Sparkles className="h-4 w-4 text-primary" aria-hidden="true" />
                Your feedback
              </h2>
              {feedback.skill_score > 0 ? (
                <span className="rounded-full bg-sage-soft px-3 py-1 text-xs font-bold text-sage">
                  {feedback.skill_score}/10
                </span>
              ) : null}
            </div>

            {fallback ? (
              <p className="mt-3 rounded-2xl bg-primary-soft p-3 text-sm leading-relaxed text-secondary-foreground">
                {fallback}
              </p>
            ) : null}

            {feedback.strengths.length ? (
              <div className="mt-4">
                <h3 className="text-sm font-bold text-foreground">What worked</h3>
                <ul className="mt-1 space-y-1">
                  {feedback.strengths.map((item) => (
                    <li key={item} className="flex gap-2 text-sm text-muted-foreground">
                      <ThumbsUp className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sage" aria-hidden="true" />
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {feedback.improvements.length ? (
              <div className="mt-4">
                <h3 className="text-sm font-bold text-foreground">Something to try next</h3>
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  {feedback.improvements.map((item) => (
                    <li key={item} className="text-sm text-muted-foreground">
                      {item}
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            <div className="mt-4">
              <h3 className="text-sm font-bold text-foreground">Suggestion</h3>
              <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                {feedback.suggestion}
              </p>
            </div>

            <div className="mt-4 rounded-2xl bg-sage-soft p-3">
              <h3 className="text-sm font-bold text-foreground">One way to say it</h3>
              <p className="mt-1 text-sm leading-relaxed text-secondary-foreground">
                {feedback.alternative_response}
              </p>
            </div>

            {fallback ? (
              <Button
                variant="secondary"
                className="mt-4 h-11 w-full rounded-2xl text-sm font-semibold"
                onClick={() => submit.mutate()}
                disabled={submit.isPending}
              >
                Try AI feedback again
              </Button>
            ) : null}
          </SectionCard>
        ) : null}
      </div>
    </AppShell>
  );
}
