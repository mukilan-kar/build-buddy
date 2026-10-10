import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, ChevronRight, Loader2, MessagesSquare, TrendingUp } from "lucide-react";
import { AppShell } from "@/components/mindlift/AppShell";
import { SectionCard } from "@/components/mindlift/SectionCard";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import {
  COMMUNICATION_CATEGORIES,
  communicationChallengesQueryOptions,
  communicationProgressQueryOptions,
  completeCommunicationChallenge,
  summariseSkills,
} from "@/lib/communication";
import { pickDailyChallenge, todayKey } from "@/lib/confidence";

export const Route = createFileRoute("/_authenticated/grow/communication/")({
  head: () => ({
    meta: [
      { title: "Improve Your Communication — MindLift" },
      {
        name: "description",
        content:
          "Practice active listening, assertiveness, empathy, conflict resolution and public speaking.",
      },
      { property: "og:title", content: "Improve Your Communication — MindLift" },
      { property: "og:description", content: "Everyday practice for real conversations." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CommunicationPage,
});

function CommunicationPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const challenges = useQuery(communicationChallengesQueryOptions);
  const progress = useQuery(communicationProgressQueryOptions(user?.id));

  const [category, setCategory] = useState<string | null>(null);

  const all = challenges.data ?? [];
  const dailyList = all.filter((c) => c.kind === "challenge");
  const scenarios = all.filter((c) => c.kind === "scenario");
  const daily = pickDailyChallenge(dailyList);
  const today = todayKey();
  const doneToday = new Set(
    (progress.data ?? [])
      .filter((p) => p.completed_at.slice(0, 10) === today)
      .map((p) => p.challenge_id),
  );

  const skills = summariseSkills(progress.data ?? []);
  const visibleScenarios = category ? scenarios.filter((s) => s.category === category) : scenarios;
  const visibleChallenges = category
    ? dailyList.filter((s) => s.category === category)
    : dailyList;

  const complete = useMutation({
    mutationFn: async (input: { challengeId: string; category: string }) => {
      if (!user) throw new Error("no user");
      await completeCommunicationChallenge({ userId: user.id, ...input });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["communication"] });
      toast.success("Logged — well done.");
    },
    onError: () => toast.error("We couldn't save that just now. Please try again."),
  });

  return (
    <AppShell title="Improve Your Communication" subtitle="Practice for real conversations">
      <div className="space-y-5">
        {challenges.isLoading ? (
          <SectionCard>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Loading your practice…
            </p>
          </SectionCard>
        ) : challenges.isError ? (
          <SectionCard>
            <p className="text-sm text-muted-foreground">
              We couldn&apos;t load this right now. Please check your connection and try again.
            </p>
          </SectionCard>
        ) : (
          <>
            {daily ? (
              <section>
                <h2 className="mb-3 font-heading text-base font-bold text-foreground">
                  Today&apos;s challenge
                </h2>
                <SectionCard className="bg-gradient-primary text-primary-foreground">
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
                    <MessagesSquare className="h-3.5 w-3.5" aria-hidden="true" />
                    {daily.category} · {daily.difficulty}
                  </span>
                  <h3 className="mt-3 font-heading text-lg font-bold">{daily.title}</h3>
                  <p className="mt-1 text-sm leading-relaxed opacity-90">{daily.description}</p>
                  {doneToday.has(daily.id) ? (
                    <p className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-white/20 px-4 py-2 text-sm font-semibold">
                      <Check className="h-4 w-4" aria-hidden="true" />
                      Completed today
                    </p>
                  ) : (
                    <Button
                      onClick={() =>
                        complete.mutate({ challengeId: daily.id, category: daily.category })
                      }
                      disabled={complete.isPending}
                      className="mt-4 h-11 w-full rounded-2xl bg-background font-heading text-sm font-bold text-primary hover:bg-background/90"
                    >
                      {complete.isPending ? (
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      ) : null}
                      Mark as done
                    </Button>
                  )}
                </SectionCard>
              </section>
            ) : null}

            <section>
              <h2 className="mb-3 font-heading text-base font-bold text-foreground">
                Skill categories
              </h2>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setCategory(null)}
                  className={`rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                    category === null
                      ? "bg-primary text-primary-foreground"
                      : "bg-primary-soft text-secondary-foreground"
                  }`}
                >
                  All
                </button>
                {COMMUNICATION_CATEGORIES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setCategory(item)}
                    className={`rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                      category === item
                        ? "bg-primary text-primary-foreground"
                        : "bg-primary-soft text-secondary-foreground"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </section>

            <section>
              <h2 className="mb-3 font-heading text-base font-bold text-foreground">
                Practice scenarios
              </h2>
              <div className="space-y-3">
                {visibleScenarios.length ? (
                  visibleScenarios.map((scenario) => (
                    <Link
                      key={scenario.id}
                      to="/grow/communication/$challengeId"
                      params={{ challengeId: scenario.id }}
                      className="block active:scale-[0.99]"
                    >
                      <SectionCard>
                        <div className="flex items-center justify-between gap-3">
                          <div>
                            <h3 className="font-heading text-sm font-bold text-foreground">
                              {scenario.title}
                            </h3>
                            <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                              {scenario.scenario}
                            </p>
                            <p className="mt-2 text-xs font-semibold text-secondary-foreground">
                              {scenario.category} · {scenario.difficulty}
                            </p>
                          </div>
                          <ChevronRight
                            className="h-5 w-5 shrink-0 text-muted-foreground"
                            aria-hidden="true"
                          />
                        </div>
                      </SectionCard>
                    </Link>
                  ))
                ) : (
                  <SectionCard>
                    <p className="text-sm text-muted-foreground">
                      No scenarios in this skill yet — try another category.
                    </p>
                  </SectionCard>
                )}
              </div>
            </section>

            <section>
              <h2 className="mb-3 font-heading text-base font-bold text-foreground">
                Daily challenges
              </h2>
              <div className="space-y-3">
                {visibleChallenges.map((challenge) => {
                  const done = doneToday.has(challenge.id);
                  return (
                    <SectionCard key={challenge.id}>
                      <h3 className="font-heading text-sm font-bold text-foreground">
                        {challenge.title}
                      </h3>
                      <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                        {challenge.description}
                      </p>
                      <p className="mt-2 text-xs font-semibold text-secondary-foreground">
                        {challenge.category} · {challenge.difficulty}
                      </p>
                      {done ? (
                        <p className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-sage">
                          <Check className="h-4 w-4" aria-hidden="true" />
                          Done today
                        </p>
                      ) : (
                        <Button
                          variant="secondary"
                          className="mt-3 h-10 w-full rounded-2xl text-sm font-semibold"
                          disabled={complete.isPending}
                          onClick={() =>
                            complete.mutate({
                              challengeId: challenge.id,
                              category: challenge.category,
                            })
                          }
                        >
                          Complete
                        </Button>
                      )}
                    </SectionCard>
                  );
                })}
              </div>
            </section>

            <section>
              <h2 className="mb-3 font-heading text-base font-bold text-foreground">
                Progress by skill
              </h2>
              <SectionCard>
                {progress.data?.length ? (
                  <ul className="space-y-3">
                    {skills.map((skill) => (
                      <li key={skill.category}>
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-semibold text-foreground">{skill.category}</p>
                          <p className="text-xs font-semibold text-secondary-foreground">
                            {skill.averageScore !== null
                              ? `${skill.averageScore}/10`
                              : "No score yet"}
                            {skill.trend === "up" ? (
                              <TrendingUp
                                className="ml-1 inline h-3.5 w-3.5 text-sage"
                                aria-label="improving"
                              />
                            ) : null}
                          </p>
                        </div>
                        <p className="mt-0.5 text-xs text-muted-foreground">
                          {skill.practices} practice{skill.practices === 1 ? "" : "s"} ·{" "}
                          {skill.challenges} challenge{skill.challenges === 1 ? "" : "s"}
                        </p>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="h-full rounded-full bg-gradient-primary"
                            style={{
                              width: `${skill.averageScore ? skill.averageScore * 10 : 0}%`,
                            }}
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No practice yet. Try a scenario and your skill progress will appear here.
                  </p>
                )}
              </SectionCard>
            </section>
          </>
        )}
      </div>
    </AppShell>
  );
}
