import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Wind } from "lucide-react";
import { AppShell } from "@/components/mindlift/AppShell";
import { SectionCard } from "@/components/mindlift/SectionCard";
import { useAuth } from "@/hooks/use-auth";
import {
  activitiesQueryOptions,
  completionsQueryOptions,
  formatDuration,
  isBreathing,
} from "@/lib/calm";

export const Route = createFileRoute("/_authenticated/calm/")({
  head: () => ({
    meta: [
      { title: "Calm — MindLift" },
      {
        name: "description",
        content:
          "Guided breathing, grounding and relaxation sessions to help you slow down and reconnect.",
      },
      { property: "og:title", content: "Calm — MindLift" },
      { property: "og:description", content: "Breathe, ground yourself and ease tension." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CalmPage,
});

function CalmPage() {
  const { user } = useAuth();
  const { data: activities, isLoading, isError } = useQuery(activitiesQueryOptions);
  const { data: completions } = useQuery(completionsQueryOptions(user?.id));

  const breathing = activities?.filter(isBreathing) ?? [];
  const others = activities?.filter((a) => !isBreathing(a)) ?? [];

  return (
    <AppShell title="Calm" subtitle="Take a moment to slow down and reconnect.">
      <div className="space-y-5">
        {isLoading ? (
          <SectionCard>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Loading your calm sessions…
            </p>
          </SectionCard>
        ) : isError ? (
          <SectionCard>
            <p className="text-sm text-muted-foreground">
              We couldn't load the sessions right now. Please check your connection and try again.
            </p>
          </SectionCard>
        ) : (
          <>
            <section>
              <h2 className="mb-3 font-heading text-base font-bold text-foreground">Breathing</h2>
              <div className="space-y-3">
                {breathing.map((activity) => (
                  <ActivityCard key={activity.id} activity={activity} timed />
                ))}
              </div>
            </section>

            <section>
              <h2 className="mb-3 font-heading text-base font-bold text-foreground">
                Calm activities
              </h2>
              <div className="space-y-3">
                {others.map((activity) => (
                  <ActivityCard key={activity.id} activity={activity} />
                ))}
              </div>
            </section>
          </>
        )}

        {completions?.length ? (
          <SectionCard>
            <h2 className="font-heading text-base font-bold text-foreground">Recent sessions</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              You've completed {completions.length} session{completions.length === 1 ? "" : "s"}.
              Last one on{" "}
              {new Date(completions[0]!.completed_at).toLocaleDateString(undefined, {
                day: "numeric",
                month: "short",
              })}
              .
            </p>
          </SectionCard>
        ) : (
          <SectionCard>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Wind className="h-4 w-4 text-sage" aria-hidden="true" />
              No sessions yet — start with a few slow breaths.
            </p>
          </SectionCard>
        )}
      </div>
    </AppShell>
  );
}

function ActivityCard({
  activity,
  timed = false,
}: {
  activity: {
    slug: string;
    title: string;
    description: string;
    duration_seconds: number;
    intensity: string;
    instructions: string[];
  };
  timed?: boolean;
}) {
  return (
    <SectionCard>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-heading text-base font-bold text-foreground">{activity.title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
            {activity.description}
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
              {timed
                ? formatDuration(activity.duration_seconds)
                : `${activity.instructions.length} steps · self-paced`}
            </span>
            <span className="rounded-full bg-sage-soft px-3 py-1 text-xs font-semibold text-sage">
              {activity.intensity}
            </span>
          </div>
        </div>
        <Link
          to="/calm/$slug"
          params={{ slug: activity.slug }}
          className="shrink-0 rounded-2xl bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-soft transition-transform active:scale-95"
        >
          Start
        </Link>
      </div>
    </SectionCard>
  );
}
