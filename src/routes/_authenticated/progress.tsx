import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AppShell } from "@/components/mindlift/AppShell";
import { SectionCard } from "@/components/mindlift/SectionCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { moodEmoji } from "@/lib/mood";
import { calcConfidenceStats, confidenceBadges } from "@/lib/confidence";
import { summariseSkills } from "@/lib/communication";
import { calcGoalProgress } from "@/lib/goals";
import { buildRecentActivity, formatWhen, monthlyCounts, progressQueryOptions, type ProgressData } from "@/lib/progress";

export const Route = createFileRoute("/_authenticated/progress")({
  head: () => ({
    meta: [
      { title: "Progress — MindLift" },
      { name: "description", content: "See your mood trends, streaks and personal goals as your MindLift journey grows." },
      { property: "og:title", content: "Progress — MindLift" },
      { property: "og:description", content: "Mood trends, streaks and goals in one calm view." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProgressPage,
});

const NOT_ENOUGH = "Not enough data yet. Keep using MindLift to see your progress.";
const axisTick = { fontSize: 11, fill: "var(--muted-foreground)" };

function Empty({ children }: { children: ReactNode }) {
  return <p className="mt-2 text-sm text-muted-foreground">{children}</p>;
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <SectionCard>
      <h2 className="font-heading text-base font-bold text-foreground">{title}</h2>
      {children}
    </SectionCard>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl bg-primary-soft p-3">
      <p className="font-heading text-2xl font-bold text-foreground">{value}</p>
      <p className="text-xs font-semibold text-secondary-foreground">{label}</p>
    </div>
  );
}

function Bar100({ percent }: { percent: number }) {
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
      <div className="h-full rounded-full bg-gradient-primary" style={{ width: `${percent}%` }} />
    </div>
  );
}

function ProgressPage() {
  const { user } = useAuth();
  const { data, isLoading, isError, refetch, isFetching } = useQuery(progressQueryOptions(user?.id));

  return (
    <AppShell title="Progress" subtitle="Your journey, gently tracked">
      {isLoading ? (
        <div className="space-y-4" aria-label="Loading your progress">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-3xl bg-muted" />
          ))}
        </div>
      ) : isError || !data ? (
        <SectionCard className="text-center">
          <p className="text-sm text-muted-foreground">Unable to load your progress. Please try again.</p>
          <Button onClick={() => void refetch()} disabled={isFetching} className="mt-3 h-11 rounded-2xl bg-gradient-primary text-sm font-bold">
            Retry
          </Button>
        </SectionCard>
      ) : (
        <Dashboard data={data} />
      )}
    </AppShell>
  );
}

function Dashboard({ data }: { data: ProgressData }) {
  const milestonesByGoal = (id: string) => data.milestones.filter((m) => m.goal_id === id);
  const latestCheckin = (id: string) => data.checkins.find((c) => c.goal_id === id && c.progress_value !== null)?.progress_value ?? null;
  const goalRows = data.goals.map((g) => ({ goal: g, progress: calcGoalProgress(g, milestonesByGoal(g.id), latestCheckin(g.id)) }));
  const activeGoals = data.goals.filter((g) => g.status !== "completed");
  const completedGoals = data.goals.length - activeGoals.length;
  const msDone = data.milestones.filter((m) => m.completed).length;
  const msPercent = data.milestones.length ? Math.round((msDone / data.milestones.length) * 100) : null;

  const confStats = calcConfidenceStats(data.confidence);
  const badges = confidenceBadges(confStats);
  const skills = summariseSkills(data.communication);

  const totalEverything =
    data.moods.length + data.journals.length + data.completions.length + data.confidence.length + data.communication.length + data.goals.length;

  // Mood
  const moodChart = data.moods.slice(-20).map((m) => ({
    label: new Date(m.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short" }),
    score: m.mood_score,
  }));
  const moodAvg = data.moods.length ? Math.round((data.moods.reduce((s, m) => s + m.mood_score, 0) / data.moods.length) * 10) / 10 : null;
  const moodDist = Object.entries(
    data.moods.reduce<Record<string, number>>((acc, m) => ({ ...acc, [m.mood_label]: (acc[m.mood_label] ?? 0) + 1 }), {}),
  ).sort((a, b) => b[1] - a[1]);
  const now = Date.now();
  const avgBetween = (from: number, to: number) => {
    const rows = data.moods.filter((m) => {
      const t = new Date(m.created_at).getTime();
      return t >= now - from * 86400000 && t < now - to * 86400000;
    });
    return rows.length ? rows.reduce((s, m) => s + m.mood_score, 0) / rows.length : null;
  };
  const thisWeek = avgBetween(7, 0);
  const lastWeek = avgBetween(14, 7);

  // Journal
  const journalMonthly = monthlyCounts(data.journals.map((j) => j.created_at));
  const patternCounts = Object.entries(
    data.analyses.flatMap((a) => a.emotional_patterns).reduce<Record<string, number>>((acc, p) => ({ ...acc, [p]: (acc[p] ?? 0) + 1 }), {}),
  ).sort((a, b) => b[1] - a[1]);

  // Calm
  const activityById = new Map(data.activities.map((a) => [a.id, a]));
  const calmByCategory = Object.entries(
    data.completions.reduce<Record<string, number>>((acc, c) => {
      const cat = activityById.get(c.activity_id)?.category ?? "Other";
      return { ...acc, [cat]: (acc[cat] ?? 0) + 1 };
    }, {}),
  )
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count);
  const calmMinutes = Math.round(data.completions.reduce((s, c) => s + (c.duration_seconds ?? 0), 0) / 60);

  const recent = buildRecentActivity(data);
  const activityMonthly = monthlyCounts(buildRecentActivity(data, 10000).map((r) => r.at));

  return (
    <div className="space-y-4">
      <Section title="Overview">
        <div className="mt-3 grid grid-cols-2 gap-2">
          <Stat label="Journal entries" value={data.journals.length} />
          <Stat label="Mood check-ins" value={data.moods.length} />
          <Stat label="Calm activities" value={data.completions.length} />
          <Stat label="Confidence challenges" value={data.confidence.length} />
          <Stat label="Communication practices" value={data.communication.length} />
          <Stat label="Active goals" value={activeGoals.length} />
          <Stat label="Completed goals" value={completedGoals} />
          <Stat label="Milestones done" value={msPercent === null ? "—" : `${msPercent}%`} />
        </div>
        {totalEverything === 0 ? <Empty>Keep using MindLift to build your progress history.</Empty> : null}
      </Section>

      <Section title="Mood progress">
        {data.moods.length === 0 ? (
          <Empty>No mood data yet. Complete your first mood check-in to see your progress.</Empty>
        ) : (
          <>
            <p className="mt-1 text-sm text-muted-foreground">
              Average mood {moodAvg}/10 across {data.moods.length} check-in{data.moods.length === 1 ? "" : "s"}.
              {thisWeek !== null && lastWeek !== null
                ? ` This week ${thisWeek.toFixed(1)} vs last week ${lastWeek.toFixed(1)}.`
                : ""}
            </p>
            {moodChart.length >= 2 ? (
              <div className="mt-3 h-44 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={moodChart} margin={{ top: 5, right: 8, left: -24, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                    <XAxis dataKey="label" tick={axisTick} interval="preserveStartEnd" />
                    <YAxis domain={[1, 10]} tick={axisTick} />
                    <Tooltip />
                    <Line type="monotone" dataKey="score" stroke="var(--primary)" strokeWidth={2} dot={{ r: 3 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <Empty>{NOT_ENOUGH}</Empty>
            )}
            {data.moods.length >= 3 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {moodDist.map(([label, n]) => (
                  <span key={label} className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-foreground">
                    {moodEmoji(label)} {label} · {n}
                  </span>
                ))}
              </div>
            ) : null}
            <ul className="mt-3 space-y-1 text-sm">
              {[...data.moods].reverse().slice(0, 3).map((m) => (
                <li key={m.id} className="flex justify-between text-muted-foreground">
                  <span className="text-foreground">{moodEmoji(m.mood_label)} {m.mood_label} · {m.mood_score}/10</span>
                  <span className="text-xs">{formatWhen(m.created_at)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>

      <Section title="Journal progress">
        {data.journals.length === 0 ? (
          <Empty>No journal entries yet.</Empty>
        ) : (
          <>
            <p className="mt-1 text-sm text-muted-foreground">
              {data.journals.length} entr{data.journals.length === 1 ? "y" : "ies"} · {data.analyses.length} with AI insight · last written {data.journals[0]?.created_at ? formatWhen(data.journals[0].created_at) : "—"}
            </p>
            {data.journals.length >= 2 && journalMonthly.some((month) => month.count > 0) ? (
              <div className="mt-3 h-36 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={journalMonthly} margin={{ top: 5, right: 8, left: -24, bottom: 0 }}>
                    <XAxis dataKey="label" tick={axisTick} interval="preserveStartEnd" />
                    <YAxis allowDecimals={false} tick={axisTick} />
                    <Tooltip />
                    <Bar dataKey="count" name="Entries" fill="var(--primary)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <Empty>{NOT_ENOUGH}</Empty>
            )}
            {patternCounts.length ? (
              <div className="mt-3">
                <p className="text-xs font-semibold text-muted-foreground">Patterns noted in your saved AI insights (not a diagnosis)</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {patternCounts.map(([p, n]) => (
                    <span key={p} className="rounded-full bg-sage-soft px-3 py-1 text-xs font-semibold text-sage">{p} · {n}</span>
                  ))}
                </div>
              </div>
            ) : null}
          </>
        )}
      </Section>

      <Section title="Calm & stress">
        {data.completions.length === 0 ? (
          <Empty>No completed activities yet.</Empty>
        ) : (
          <>
            <p className="mt-1 text-sm text-muted-foreground">
              {data.completions.length} completed · {calmMinutes} min total
            </p>
            <ul className="mt-3 space-y-2">
              {calmByCategory.map((c) => (
                <li key={c.category}>
                  <div className="flex justify-between text-sm"><span className="text-foreground">{c.category}</span><span className="text-muted-foreground">{c.count}</span></div>
                  <Bar100 percent={Math.round((c.count / data.completions.length) * 100)} />
                </li>
              ))}
            </ul>
            <ul className="mt-3 space-y-1 text-sm">
              {data.completions.slice(0, 3).map((c) => (
                <li key={c.id} className="flex justify-between">
                  <span className="text-foreground">{activityById.get(c.activity_id)?.title ?? "Activity"}</span>
                  <span className="text-xs text-muted-foreground">{formatWhen(c.completed_at)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>

      <Section title="Confidence">
        {data.confidence.length === 0 && data.confidenceJournal.length === 0 ? (
          <Empty>No confidence activity yet. Try today's challenge in Grow.</Empty>
        ) : (
          <>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <Stat label="Challenges" value={confStats.total} />
              <Stat label="Current streak" value={confStats.currentStreak} />
              <Stat label="Best streak" value={confStats.bestStreak} />
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{data.confidenceJournal.length} confidence journal entr{data.confidenceJournal.length === 1 ? "y" : "ies"}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {badges.filter((b) => b.earned).map((b) => (
                <span key={b.name} className="rounded-full bg-peach/20 px-3 py-1 text-xs font-semibold text-foreground">🏅 {b.name}</span>
              ))}
              {badges.every((b) => !b.earned) ? <span className="text-xs text-muted-foreground">No badges earned yet.</span> : null}
            </div>
          </>
        )}
      </Section>

      <Section title="Communication">
        {data.communication.length === 0 ? (
          <Empty>No communication practice yet.</Empty>
        ) : (
          <ul className="mt-3 space-y-3">
            {skills.map((s) => (
              <li key={s.category}>
                <div className="flex justify-between text-sm">
                  <span className="text-foreground">{s.category}</span>
                  <span className="text-muted-foreground">
                    {s.practices + s.challenges === 0
                      ? "Not started"
                      : `${s.practices + s.challenges} done${s.averageScore !== null ? ` · avg ${s.averageScore}/10` : ""}${s.trend ? ` · ${s.trend}` : ""}`}
                  </span>
                </div>
                {s.averageScore !== null ? <Bar100 percent={Math.round(s.averageScore * 10)} /> : null}
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Personal goals">
        {data.goals.length === 0 ? (
          <Empty>No goals yet. <Link to="/grow/goals/new" className="font-semibold text-primary">Create one</Link></Empty>
        ) : (
          <ul className="mt-3 space-y-3">
            {goalRows.map(({ goal, progress }) => (
              <li key={goal.id}>
                <Link to="/grow/goals/$goalId" params={{ goalId: goal.id }} className="block">
                  <div className="flex justify-between gap-2 text-sm">
                    <span className="min-w-0 truncate text-foreground">{goal.title}</span>
                    <span className="shrink-0 text-muted-foreground">
                      {goal.status === "completed"
                        ? "Completed"
                        : progress.total
                          ? `${progress.done}/${progress.total} · ${progress.percent}%`
                          : progress.source === "checkin"
                            ? `${progress.percent}%`
                            : "Not started"}
                    </span>
                  </div>
                  <Bar100 percent={progress.percent} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Recent activity">
        {recent.length === 0 ? (
          <Empty>Keep using MindLift to build your progress history.</Empty>
        ) : (
          <>
            {recent.length >= 3 && activityMonthly.some((month) => month.count > 0) ? (
              <div className="mt-3 h-32 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activityMonthly} margin={{ top: 5, right: 8, left: -24, bottom: 0 }}>
                    <XAxis dataKey="label" tick={axisTick} interval="preserveStartEnd" />
                    <YAxis allowDecimals={false} tick={axisTick} />
                    <Tooltip />
                    <Bar dataKey="count" name="Activities" fill="var(--sage)" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : null}
            <ul className="mt-3 space-y-2">
              {recent.map((r) => (
                <li key={r.id} className="flex items-start justify-between gap-2 text-sm">
                  <span className="min-w-0">
                    <span className="mr-2 rounded-full bg-muted px-2 py-0.5 text-xs font-semibold text-muted-foreground">{r.kind}</span>
                    <span className="text-foreground">{r.title}</span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatWhen(r.at)}</span>
                </li>
              ))}
            </ul>
          </>
        )}
      </Section>
    </div>
  );
}
