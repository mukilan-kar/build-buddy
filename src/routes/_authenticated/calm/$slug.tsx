import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { AppShell } from "@/components/mindlift/AppShell";
import { SectionCard } from "@/components/mindlift/SectionCard";
import { Button } from "@/components/ui/button";
import { BreathingSession } from "@/components/mindlift/BreathingSession";
import { GuidedActivitySession } from "@/components/mindlift/GuidedActivitySession";
import { useAuth } from "@/hooks/use-auth";
import { latestMoodQueryOptions } from "@/lib/mood";
import {
  activityBySlugQueryOptions,
  BREATHING_PATTERNS,
  formatDuration,
  saveActivityCompletion,
} from "@/lib/calm";

export const Route = createFileRoute("/_authenticated/calm/$slug")({
  head: () => ({
    meta: [
      { title: "Calm session — MindLift" },
      {
        name: "description",
        content: "A guided breathing or relaxation session to help you unwind at your own pace.",
      },
      { property: "og:title", content: "Calm session — MindLift" },
      { property: "og:description", content: "Follow a gentle guided session, step by step." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CalmSessionPage,
  errorComponent: () => (
    <AppShell title="Calm">
      <SectionCard>
        <p className="text-sm text-muted-foreground">
          Something went wrong loading this session. Please try again in a moment.
        </p>
      </SectionCard>
    </AppShell>
  ),
  notFoundComponent: () => (
    <AppShell title="Calm">
      <SectionCard>
        <p className="text-sm text-muted-foreground">We couldn't find that session.</p>
      </SectionCard>
    </AppShell>
  ),
});

type Stage = "intro" | "running" | "done";

function CalmSessionPage() {
  const { slug } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: activity, isLoading, isError } = useQuery(activityBySlugQueryOptions(slug));
  const { data: latestMood } = useQuery(latestMoodQueryOptions(user?.id));

  const [stage, setStage] = useState<Stage>("intro");
  const [elapsed, setElapsed] = useState(0);
  const [afterMood, setAfterMood] = useState(7);
  const [saving, setSaving] = useState(false);

  if (isLoading) {
    return (
      <AppShell title="Calm">
        <SectionCard>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Loading session…
          </p>
        </SectionCard>
      </AppShell>
    );
  }

  if (isError || !activity) {
    return (
      <AppShell title="Calm">
        <SectionCard>
          <p className="text-sm text-muted-foreground">
            We couldn't load this session right now. Please check your connection and try again.
          </p>
          <Link to="/calm" className="mt-3 inline-flex text-sm font-semibold text-primary">
            Back to Calm
          </Link>
        </SectionCard>
      </AppShell>
    );
  }

  const pattern = BREATHING_PATTERNS[activity.slug];

  function finish(seconds: number) {
    setElapsed(seconds);
    setStage("done");
  }

  async function saveCompletion() {
    if (!user || !activity) return;
    setSaving(true);
    try {
      await saveActivityCompletion({
        userId: user.id,
        activityId: activity.id,
        beforeMood: latestMood?.mood_score ?? null,
        afterMood,
        durationSeconds: elapsed,
      });
      await queryClient.invalidateQueries({ queryKey: ["activity-completions"] });
      toast.success("Session saved");
      navigate({ to: "/calm" });
    } catch {
      toast.error("We couldn't save your session. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  if (stage === "running") {
    return pattern ? (
      <BreathingSession
        title={activity.title}
        phases={pattern}
        totalSeconds={activity.duration_seconds}
        onFinish={finish}
        onExit={() => finish(elapsed)}
      />
    ) : (
      <GuidedActivitySession
        title={activity.title}
        instructions={activity.instructions}
        onFinish={() => finish(0)}
        onExit={() => navigate({ to: "/calm" })}
      />
    );
  }

  if (stage === "done") {
    return (
      <AppShell title="Well done" subtitle="You completed your session." showProfile={false}>
        <div className="space-y-5">
          <SectionCard className="bg-gradient-sage">
            <p className="font-heading text-base font-bold text-sage-foreground">
              {activity.title}
            </p>
            <p className="mt-1 text-sm text-sage-foreground/90">
              That's a kind thing to do for yourself today.
            </p>
          </SectionCard>

          <SectionCard>
            <div className="flex items-center justify-between">
              <h2 className="font-heading text-base font-bold text-foreground">
                How do you feel now?
              </h2>
              <span className="font-heading text-lg font-bold text-primary">{afterMood}/10</span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              step={1}
              value={afterMood}
              onChange={(e) => setAfterMood(Number(e.target.value))}
              aria-label="How you feel now, from 1 to 10"
              className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-full bg-muted accent-primary"
            />
            <div className="mt-2 flex justify-between text-xs text-muted-foreground">
              <span>Tense</span>
              <span>Calm</span>
            </div>
          </SectionCard>

          <Button
            onClick={saveCompletion}
            disabled={saving}
            className="h-12 w-full rounded-2xl bg-gradient-primary font-heading text-sm font-bold"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            Save session
          </Button>
        </div>
      </AppShell>
    );
  }

  return (
    <AppShell title={activity.title} subtitle={activity.description}>
      <div className="space-y-5">
        <SectionCard>
          <div className="flex flex-wrap gap-2">
            {pattern ? (
              <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
                {formatDuration(activity.duration_seconds)}
              </span>
            ) : (
              <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
                {activity.instructions.length} steps · self-paced
              </span>
            )}
            <span className="rounded-full bg-sage-soft px-3 py-1 text-xs font-semibold text-sage">
              {activity.intensity}
            </span>
            <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-primary capitalize">
              {activity.category}
            </span>
          </div>
          <h2 className="mt-4 font-heading text-base font-bold text-foreground">How it works</h2>
          <ol className="mt-2 space-y-2">
            {activity.instructions.map((step, index) => (
              <li key={step} className="flex gap-3 text-sm leading-relaxed text-muted-foreground">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-bold text-foreground">
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </SectionCard>

        <Button
          onClick={() => setStage("running")}
          className="h-12 w-full rounded-2xl bg-gradient-primary font-heading text-sm font-bold"
        >
          Start Activity
        </Button>
      </div>
    </AppShell>
  );
}
