import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { MessagesSquare, Sparkles, Target } from "lucide-react";
import { AppShell } from "@/components/mindlift/AppShell";
import { SectionCard } from "@/components/mindlift/SectionCard";
import { useAuth } from "@/hooks/use-auth";
import { calcConfidenceStats, confidenceProgressQueryOptions } from "@/lib/confidence";
import { communicationProgressQueryOptions } from "@/lib/communication";
import { goalsQueryOptions } from "@/lib/goals";

export const Route = createFileRoute("/_authenticated/grow/")({
  head: () => ({
    meta: [
      { title: "Grow — MindLift" },
      {
        name: "description",
        content: "Build confidence and communication skills with small, gentle daily challenges.",
      },
      { property: "og:title", content: "Grow — MindLift" },
      {
        property: "og:description",
        content: "Confidence and communication practice, one small step at a time.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GrowPage,
});

function GrowPage() {
  const { user } = useAuth();
  const { data: confidence } = useQuery(confidenceProgressQueryOptions(user?.id));
  const { data: communication } = useQuery(communicationProgressQueryOptions(user?.id));
  const { data: goals } = useQuery(goalsQueryOptions(user?.id));

  const stats = calcConfidenceStats(confidence ?? []);
  const activeGoals = (goals ?? []).filter((g) => g.status !== "completed").length;
  const completedGoals = (goals ?? []).filter((g) => g.status === "completed").length;

  return (
    <AppShell title="Grow" subtitle="Small steps, real confidence">
      <div className="space-y-4">
        <Link to="/grow/confidence" className="block active:scale-[0.99]">
          <SectionCard>
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                <Sparkles className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-heading text-base font-bold text-foreground">Confidence</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Daily challenges, affirmations and a journal for your wins.
                </p>
                <p className="mt-2 text-xs font-semibold text-secondary-foreground">
                  {stats.total > 0
                    ? `${stats.total} challenge${stats.total === 1 ? "" : "s"} completed · ${stats.currentStreak}-day streak`
                    : "Start your first challenge today"}
                </p>
              </div>
            </div>
          </SectionCard>
        </Link>

        <Link to="/grow/communication" className="block active:scale-[0.99]">
          <SectionCard>
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sage-soft text-sage">
                <MessagesSquare className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-heading text-base font-bold text-foreground">Communication</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Practice listening, assertiveness, empathy and speaking up.
                </p>
                <p className="mt-2 text-xs font-semibold text-secondary-foreground">
                  {communication?.length
                    ? `${communication.length} practice${communication.length === 1 ? "" : "s"} logged`
                    : "Try your first scenario"}
                </p>
              </div>
            </div>
          </SectionCard>
        </Link>

        <Link to="/grow/goals" className="block active:scale-[0.99]">
          <SectionCard>
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                <Target className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="font-heading text-base font-bold text-foreground">Personal Goals</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  Set goals, add milestones and track your own progress.
                </p>
                <p className="mt-2 text-xs font-semibold text-secondary-foreground">
                  {goals?.length
                    ? `${activeGoals} active · ${completedGoals} completed`
                    : "Create your first goal"}
                </p>
              </div>
            </div>
          </SectionCard>
        </Link>
      </div>
    </AppShell>
  );
}
