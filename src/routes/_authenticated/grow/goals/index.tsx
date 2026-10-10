import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Loader2, Plus, Target } from "lucide-react";
import { AppShell } from "@/components/mindlift/AppShell";
import { SectionCard } from "@/components/mindlift/SectionCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import {
  allMilestonesQueryOptions,
  calcGoalProgress,
  formatDueDate,
  goalsQueryOptions,
  type Goal,
  type GoalMilestone,
} from "@/lib/goals";

export const Route = createFileRoute("/_authenticated/grow/goals/")({
  head: () => ({
    meta: [
      { title: "Personal Goals — MindLift" },
      {
        name: "description",
        content: "Set personal growth goals, break them into milestones and track real progress.",
      },
      { property: "og:title", content: "Personal Goals — MindLift" },
      {
        property: "og:description",
        content: "Create goals, add milestones and watch your progress grow.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GoalsPage,
});

function GoalCard({ goal, milestones }: { goal: Goal; milestones: GoalMilestone[] }) {
  const progress = calcGoalProgress(goal, milestones);
  return (
    <Link to="/grow/goals/$goalId" params={{ goalId: goal.id }} className="block active:scale-[0.99]">
      <SectionCard>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="font-heading text-base font-bold text-foreground">{goal.title}</h3>
            <p className="mt-1 text-xs font-semibold text-primary">{goal.category}</p>
          </div>
          <span
            className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
              goal.status === "completed"
                ? "bg-sage-soft text-sage"
                : "bg-primary-soft text-primary"
            }`}
          >
            {goal.status === "completed" ? "Completed" : "Active"}
          </span>
        </div>

        <div className="mt-3">
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full rounded-full bg-gradient-primary transition-all"
              style={{ width: `${progress.percent}%` }}
            />
          </div>
          <div className="mt-2 flex items-center justify-between text-xs text-muted-foreground">
            <span>
              {progress.total > 0
                ? `${progress.done}/${progress.total} milestones · ${progress.percent}%`
                : progress.source === "checkin"
                  ? `${progress.percent}% from your last check-in`
                  : "No progress recorded yet"}
            </span>
            <span>{formatDueDate(goal.due_date)}</span>
          </div>
        </div>
      </SectionCard>
    </Link>
  );
}

function GoalsPage() {
  const { user } = useAuth();
  const { data: goals, isLoading, isError, refetch } = useQuery(goalsQueryOptions(user?.id));
  const { data: milestones } = useQuery(allMilestonesQueryOptions(user?.id));

  const byGoal = (goalId: string) => (milestones ?? []).filter((m) => m.goal_id === goalId);
  const active = (goals ?? []).filter((g) => g.status !== "completed");
  const completed = (goals ?? []).filter((g) => g.status === "completed");

  return (
    <AppShell title="Personal Goals" subtitle="Small steps you choose for yourself">
      <div className="space-y-5">
        <Link to="/grow/goals/new" className="block">
          <Button className="h-12 w-full rounded-2xl bg-gradient-primary font-heading text-sm font-bold">
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add New Goal
          </Button>
        </Link>

        {isLoading ? (
          <SectionCard>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Loading your goals…
            </p>
          </SectionCard>
        ) : isError ? (
          <SectionCard>
            <p className="text-sm text-muted-foreground">
              We couldn't reach your goals right now. Check your connection and try again.
            </p>
            <Button
              variant="outline"
              onClick={() => void refetch()}
              className="mt-3 h-10 rounded-2xl text-sm font-semibold"
            >
              Retry
            </Button>
          </SectionCard>
        ) : goals && goals.length === 0 ? (
          <SectionCard className="text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-soft text-primary">
              <Target className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-3 font-heading text-base font-bold text-foreground">No goals yet</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Create your first goal and break it into small milestones.
            </p>
          </SectionCard>
        ) : (
          <div className="space-y-5">
            {active.length ? (
              <section className="space-y-3">
                <h2 className="font-heading text-sm font-bold text-muted-foreground">
                  Active goals
                </h2>
                {active.map((goal) => (
                  <GoalCard key={goal.id} goal={goal} milestones={byGoal(goal.id)} />
                ))}
              </section>
            ) : null}

            {completed.length ? (
              <section className="space-y-3">
                <h2 className="font-heading text-sm font-bold text-muted-foreground">
                  Completed goals
                </h2>
                {completed.map((goal) => (
                  <GoalCard key={goal.id} goal={goal} milestones={byGoal(goal.id)} />
                ))}
              </section>
            ) : null}
          </div>
        )}
      </div>
    </AppShell>
  );
}
