import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookHeart, Wind, Sparkles, Flame, SmilePlus, StickyNote } from "lucide-react";
import { AppShell } from "@/components/mindlift/AppShell";
import { SectionCard } from "@/components/mindlift/SectionCard";
import { useAuth } from "@/hooks/use-auth";
import { profileQueryOptions } from "@/lib/profile";
import { latestMoodQueryOptions, moodEmoji } from "@/lib/mood";
import { journalListQueryOptions } from "@/lib/journal";
import { quickNotesQueryOptions } from "@/lib/quick-notes";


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
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: HomePage,
});

const quickActions = [
  { to: "/journal/new", label: "New entry", icon: BookHeart, tone: "bg-gradient-primary" },
  { to: "/mood", label: "Check mood", icon: SmilePlus, tone: "bg-gradient-peach" },
  { to: "/calm", label: "Breathe", icon: Wind, tone: "bg-gradient-sage" },
  { to: "/notes", label: "Note", icon: StickyNote, tone: "bg-gradient-primary" },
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
  const { data: notes } = useQuery(quickNotesQueryOptions(user?.id));
  const activeNotes = notes?.filter((n) => !n.completed).length ?? 0;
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
          <div className="grid grid-cols-4 gap-2">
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
          {latestMood ? (
            <div>
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="font-heading text-base font-bold text-foreground">Today's mood</h2>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    {latestMood.mood_label}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Score: {latestMood.mood_score}/10
                  </p>
                </div>
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-2xl">
                  {moodEmoji(latestMood.mood_label)}
                </span>
              </div>
              {latestMood.mood_tags?.length ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {latestMood.mood_tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              ) : null}
              <Link
                to="/mood"
                className="mt-3 inline-flex text-xs font-semibold text-primary"
              >
                Check in again
              </Link>
            </div>
          ) : (
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="font-heading text-base font-bold text-foreground">
                  How are you feeling today?
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  A quick check-in takes less than a minute.
                </p>
              </div>
              <Link
                to="/mood"
                className="shrink-0 rounded-2xl bg-gradient-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-soft"
              >
                Check in
              </Link>
            </div>
          )}
        </SectionCard>

        <SectionCard>
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-base font-bold text-foreground">
                Things to Remember
              </h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {activeNotes > 0
                  ? `${activeNotes} active note${activeNotes === 1 ? "" : "s"}`
                  : "Nothing saved yet — add a reminder."}
              </p>
            </div>
            <Link
              to="/notes"
              className="shrink-0 rounded-2xl bg-muted px-4 py-2.5 text-sm font-semibold text-foreground"
            >
              Open
            </Link>
          </div>
        </SectionCard>

        <SectionCard className="bg-gradient-sage">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-base font-bold text-sage-foreground">
                Take a Calm Break
              </h2>
              <p className="mt-1 text-sm text-sage-foreground/90">
                A few guided breaths can reset your day.
              </p>
            </div>
            <Link
              to="/calm"
              className="shrink-0 rounded-2xl bg-background/90 px-4 py-2.5 text-sm font-semibold text-foreground shadow-soft"
            >
              Start
            </Link>
          </div>
        </SectionCard>


        <SectionCard>
          <h2 className="font-heading text-base font-bold text-foreground">Progress snapshot</h2>
          <div className="mt-3 grid grid-cols-3 gap-3 text-center">
            {[
              { label: "Mood logs", value: latestMood ? "1+" : "0" },
              { label: "Entries", value: String(entries?.length ?? 0) },
              { label: "Insights", value: String(entries?.filter((e) => e.nlp_analysis?.length).length ?? 0) },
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
