import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BookHeart, Plus, Sparkles } from "lucide-react";
import { AppShell } from "@/components/mindlift/AppShell";
import { SectionCard } from "@/components/mindlift/SectionCard";
import { useAuth } from "@/hooks/use-auth";
import { journalListQueryOptions } from "@/lib/journal";

export const Route = createFileRoute("/_authenticated/journal/")({
  head: () => ({
    meta: [
      { title: "Journal — MindLift" },
      {
        name: "description",
        content: "Your private MindLift journal: write freely and revisit your reflections.",
      },
      { property: "og:title", content: "Journal — MindLift" },
      { property: "og:description", content: "Write privately and revisit your reflections." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: JournalPage,
});

function formatDate(value: string) {
  return new Date(value).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function JournalPage() {
  const { user } = useAuth();
  const { data: entries, isLoading } = useQuery(journalListQueryOptions(user?.id));

  return (
    <AppShell title="Journal" subtitle="A private page, just for you">
      <div className="space-y-4">
        <Link
          to="/journal/new"
          className="flex items-center justify-center gap-2 rounded-3xl bg-gradient-primary px-5 py-4 font-heading text-sm font-bold text-primary-foreground shadow-card transition-transform active:scale-95"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          New journal entry
        </Link>

        {isLoading ? (
          <SectionCard className="text-center text-sm text-muted-foreground">
            Loading your entries…
          </SectionCard>
        ) : !entries || entries.length === 0 ? (
          <SectionCard className="text-center">
            <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft">
              <BookHeart className="h-6 w-6 text-primary" aria-hidden="true" />
            </span>
            <h2 className="mt-3 font-heading text-lg font-bold text-foreground">No entries yet</h2>
            <p className="mx-auto mt-2 max-w-xs text-sm leading-relaxed text-muted-foreground">
              Your journal is completely private. Start with a few honest lines about your day.
            </p>
          </SectionCard>
        ) : (
          <ul className="space-y-3">
            {entries.map((entry) => (
              <li key={entry.id}>
                <Link
                  to="/journal/$entryId"
                  params={{ entryId: entry.id }}
                  className="block rounded-3xl bg-card p-4 shadow-card transition-transform active:scale-[0.99]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-muted-foreground">
                      {formatDate(entry.created_at)}
                    </span>
                    {entry.nlp_analysis?.length ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2 py-0.5 text-[11px] font-semibold text-primary">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        {entry.nlp_analysis[0]?.sentiment}
                      </span>
                    ) : null}
                  </div>
                  {entry.prompt ? (
                    <p className="mt-2 text-xs font-semibold text-primary">{entry.prompt}</p>
                  ) : null}
                  <p className="mt-1 line-clamp-3 text-sm leading-relaxed text-foreground">
                    {entry.content}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </AppShell>
  );
}
