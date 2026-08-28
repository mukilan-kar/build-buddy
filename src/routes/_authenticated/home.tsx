import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookHeart, Wind, Sparkles, Flame, SmilePlus } from "lucide-react";
import { AppShell } from "@/components/mindlift/AppShell";
import { SectionCard } from "@/components/mindlift/SectionCard";
import { useAuth } from "@/hooks/use-auth";
import { profileQueryOptions } from "@/lib/profile";
import { latestMoodQueryOptions, moodEmoji } from "@/lib/mood";
import { journalListQueryOptions } from "@/lib/journal";

export const Route = createFileRoute("/_authenticated/home")({
  head: () => ({
    meta: [
      { title: "Home — MindLift" },
      {
        name: "description",
        content: "Your daily MindLift check-in: mood, insight and quick calming actions.",
      },
      { property: "og:title", content: "Home — MindLift" },
      { property: "og:description", content: "Your daily MindLift check-in and quick actions." },
    ],
  }),
  component: HomePage,
});

const quickActions = [
  { to: "/journal/new", label: "New entry", icon: BookHeart, tone: "bg-gradient-primary" },
  { to: "/mood", label: "Check mood", icon: SmilePlus, tone: "bg-gradient-peach" },
  { to: "/calm", label: "Breathe", icon: Wind, tone: "bg-gradient-sage" },
] as const;

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

function HomePage() {
  const { user } = useAuth();
  const { data: profile } = useQuery(profileQueryOptions(user?.id));
  const { data: latestMood } = useQuery(latestMoodQueryOptions(user?.id));
  const { data: entries } = useQuery(journalListQueryOptions(user?.id));
  const name = profile?.full_name?.split(" ")[0] || "friend";

  return (
    <AppShell title={`${greeting()}, ${name}`} subtitle="How are you feeling right now?">
      <div className="space-y-5">
        <SectionCard className="bg-gradient-primary">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary-foreground/20">
              <Sparkles className="h-5 w-5 text-primary-foreground" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-heading text-base font-bold text-primary-foreground">
                Daily insight
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-primary-foreground/90">
                Noticing how you feel is already progress. Start with one small check-in today —
                that's enough.
              </p>
            </div>
          </div>
        </SectionCard>

        <div>
          <h2 className="mb-3 font-heading text-base font-bold text-foreground">Quick actions</h2>
          <div className="grid grid-cols-3 gap-3">
            {quickActions.map(({ to, label, icon: Icon, tone }) => (
              <Link
                key={to}
                to={to}
                className="flex flex-col items-center gap-2 rounded-3xl bg-card p-3 shadow-soft transition-transform active:scale-95"
              >
                <span className={`flex h-11 w-11 items-center justify-center rounded-2xl ${tone}`}>
                  <Icon className="h-5 w-5 text-primary-foreground" aria-hidden="true" />
                </span>
                <span className="text-center text-xs font-semibold text-foreground">{label}</span>
              </Link>
            ))}
          </div>
        </div>

        <SectionCard>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-heading text-base font-bold text-foreground">Today's mood</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Mood check-in arrives in the next phase.
              </p>
            </div>
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-2xl">
              🙂
            </span>
          </div>
        </SectionCard>

        <SectionCard>
          <h2 className="font-heading text-base font-bold text-foreground">Progress snapshot</h2>
          <div className="mt-3 grid grid-cols-3 gap-3 text-center">
            {[
              { label: "Streak", value: "0" },
              { label: "Entries", value: "0" },
              { label: "Sessions", value: "0" },
            ].map((stat) => (
              <div key={stat.label} className="rounded-2xl bg-muted px-2 py-3">
                <p className="font-heading text-xl font-bold text-foreground">{stat.value}</p>
                <p className="mt-0.5 text-xs text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </div>
          <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
            <Flame className="h-3.5 w-3.5 text-peach" aria-hidden="true" />
            Your stats grow as you use MindLift.
          </p>
        </SectionCard>
      </div>
    </AppShell>
  );
}
