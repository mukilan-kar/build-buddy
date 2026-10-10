import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  Award,
  Check,
  Copy,
  Flame,
  Heart,
  Loader2,
  Pencil,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { AppShell } from "@/components/mindlift/AppShell";
import { SectionCard } from "@/components/mindlift/SectionCard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import {
  AFFIRMATION_CATEGORIES,
  CONFIDENCE_JOURNAL_CATEGORIES,
  affirmationFavoritesQueryOptions,
  affirmationsQueryOptions,
  calcConfidenceStats,
  completeConfidenceChallenge,
  confidenceBadges,
  confidenceChallengesQueryOptions,
  confidenceJournalQueryOptions,
  confidenceProgressQueryOptions,
  createConfidenceEntry,
  deleteConfidenceEntry,
  pickDailyChallenge,
  todayKey,
  toggleAffirmationFavorite,
  updateConfidenceEntry,
} from "@/lib/confidence";

export const Route = createFileRoute("/_authenticated/grow/confidence")({
  head: () => ({
    meta: [
      { title: "Build Your Confidence — MindLift" },
      {
        name: "description",
        content:
          "Daily confidence challenges, supportive affirmations and a private journal for your wins.",
      },
      { property: "og:title", content: "Build Your Confidence — MindLift" },
      { property: "og:description", content: "Small steps. Stronger you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ConfidencePage,
});

function ConfidencePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const challenges = useQuery(confidenceChallengesQueryOptions);
  const progress = useQuery(confidenceProgressQueryOptions(user?.id));
  const journal = useQuery(confidenceJournalQueryOptions(user?.id));
  const affirmations = useQuery(affirmationsQueryOptions);
  const favorites = useQuery(affirmationFavoritesQueryOptions(user?.id));

  const [affirmationCategory, setAffirmationCategory] = useState<string>(
    AFFIRMATION_CATEGORIES[0],
  );
  const [affirmationIndex, setAffirmationIndex] = useState(0);
  const [entryDraft, setEntryDraft] = useState("");
  const [entryCategory, setEntryCategory] = useState<string>(CONFIDENCE_JOURNAL_CATEGORIES[0]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");

  const today = todayKey();
  const completedToday = new Set(
    (progress.data ?? []).filter((p) => p.completed_on === today).map((p) => p.challenge_id),
  );
  const stats = useMemo(() => calcConfidenceStats(progress.data ?? []), [progress.data]);
  const badges = confidenceBadges(stats);
  const featured = pickDailyChallenge(challenges.data ?? []);

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["confidence"] });

  const complete = useMutation({
    mutationFn: async (challengeId: string) => {
      if (!user) throw new Error("no user");
      await completeConfidenceChallenge(user.id, challengeId);
    },
    onSuccess: async () => {
      await invalidate();
      toast.success("Nice work — that counts.");
    },
    onError: () => toast.error("We couldn't save that just now. Please try again."),
  });

  const addEntry = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("no user");
      return createConfidenceEntry({
        userId: user.id,
        content: entryDraft,
        category: entryCategory,
      });
    },
    onSuccess: async () => {
      setEntryDraft("");
      await invalidate();
      toast.success("Saved to your confidence journal");
    },
    onError: () => toast.error("We couldn't save your entry. Please try again."),
  });

  const saveEdit = useMutation({
    mutationFn: async (id: string) => updateConfidenceEntry(id, { content: editDraft.trim() }),
    onSuccess: async () => {
      setEditingId(null);
      await invalidate();
      toast.success("Entry updated");
    },
    onError: () => toast.error("We couldn't update that entry."),
  });

  const removeEntry = useMutation({
    mutationFn: async (id: string) => deleteConfidenceEntry(id),
    onSuccess: async () => {
      await invalidate();
      toast.success("Entry deleted");
    },
    onError: () => toast.error("We couldn't delete that entry."),
  });

  const favoriteMutation = useMutation({
    mutationFn: async (input: { affirmationId: string; existingId?: string }) => {
      if (!user) throw new Error("no user");
      return toggleAffirmationFavorite({ userId: user.id, ...input });
    },
    onSuccess: async (added) => {
      await invalidate();
      toast.success(added ? "Added to favourites" : "Removed from favourites");
    },
    onError: () => toast.error("We couldn't update your favourites."),
  });

  const categoryAffirmations = (affirmations.data ?? []).filter(
    (a) => a.category === affirmationCategory,
  );
  const currentAffirmation = categoryAffirmations.length
    ? categoryAffirmations[affirmationIndex % categoryAffirmations.length]
    : undefined;
  const favoriteRow = currentAffirmation
    ? (favorites.data ?? []).find((f) => f.affirmation_id === currentAffirmation.id)
    : undefined;

  return (
    <AppShell title="Build Your Confidence" subtitle="Small steps. Stronger you.">
      <div className="space-y-5">
        {/* Streak + badges */}
        <SectionCard>
          <div className="grid grid-cols-3 gap-2 text-center">
            <Stat label="Current streak" value={`${stats.currentStreak}d`} />
            <Stat label="Best streak" value={`${stats.bestStreak}d`} />
            <Stat label="Completed" value={`${stats.total}`} />
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            {badges.map((badge) => (
              <span
                key={badge.name}
                title={badge.description}
                className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold ${
                  badge.earned
                    ? "bg-sage-soft text-sage"
                    : "bg-muted text-muted-foreground opacity-70"
                }`}
              >
                {badge.earned ? (
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                {badge.name}
              </span>
            ))}
          </div>
        </SectionCard>

        {/* Today's challenge */}
        <section>
          <h2 className="mb-3 font-heading text-base font-bold text-foreground">
            Today&apos;s challenge
          </h2>
          {challenges.isLoading ? (
            <LoadingCard label="Loading your challenge…" />
          ) : challenges.isError ? (
            <ErrorCard />
          ) : featured ? (
            <SectionCard className="bg-gradient-primary text-primary-foreground">
              <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-xs font-semibold">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                {featured.difficulty}
              </span>
              <h3 className="mt-3 font-heading text-lg font-bold">{featured.title}</h3>
              <p className="mt-1 text-sm leading-relaxed opacity-90">{featured.description}</p>
              {completedToday.has(featured.id) ? (
                <p className="mt-4 inline-flex items-center gap-2 rounded-2xl bg-white/20 px-4 py-2 text-sm font-semibold">
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Completed today
                </p>
              ) : (
                <Button
                  onClick={() => complete.mutate(featured.id)}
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
          ) : null}
        </section>

        {/* All challenges */}
        <section>
          <h2 className="mb-3 font-heading text-base font-bold text-foreground">
            More confidence challenges
          </h2>
          <div className="space-y-3">
            {(challenges.data ?? [])
              .filter((c) => c.id !== featured?.id)
              .map((challenge) => {
                const done = completedToday.has(challenge.id);
                const lastDone = (progress.data ?? []).find(
                  (p) => p.challenge_id === challenge.id,
                );
                return (
                  <SectionCard key={challenge.id}>
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="font-heading text-sm font-bold text-foreground">
                          {challenge.title}
                        </h3>
                        <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                          {challenge.description}
                        </p>
                        <p className="mt-2 text-xs font-semibold text-secondary-foreground">
                          {challenge.difficulty}
                          {lastDone
                            ? ` · last done ${new Date(lastDone.completed_at).toLocaleDateString(
                                undefined,
                                { day: "numeric", month: "short" },
                              )}`
                            : ""}
                        </p>
                      </div>
                    </div>
                    {done ? (
                      <p className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-sage">
                        <Check className="h-4 w-4" aria-hidden="true" />
                        Done today
                      </p>
                    ) : (
                      <Button
                        variant="secondary"
                        onClick={() => complete.mutate(challenge.id)}
                        disabled={complete.isPending}
                        className="mt-3 h-10 w-full rounded-2xl text-sm font-semibold"
                      >
                        Complete
                      </Button>
                    )}
                  </SectionCard>
                );
              })}
          </div>
        </section>

        {/* Affirmations */}
        <section>
          <h2 className="mb-3 font-heading text-base font-bold text-foreground">Affirmations</h2>
          <div className="mb-3 flex flex-wrap gap-2">
            {AFFIRMATION_CATEGORIES.map((category) => (
              <button
                key={category}
                type="button"
                onClick={() => {
                  setAffirmationCategory(category);
                  setAffirmationIndex(0);
                }}
                className={`rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                  affirmationCategory === category
                    ? "bg-primary text-primary-foreground"
                    : "bg-primary-soft text-secondary-foreground"
                }`}
              >
                {category}
              </button>
            ))}
          </div>
          <SectionCard>
            {affirmations.isLoading ? (
              <p className="text-sm text-muted-foreground">Loading affirmations…</p>
            ) : currentAffirmation ? (
              <>
                <p className="font-heading text-lg font-bold leading-snug text-foreground">
                  “{currentAffirmation.text}”
                </p>
                <div className="mt-4 flex gap-2">
                  <Button
                    variant="secondary"
                    className="h-11 flex-1 rounded-2xl text-sm font-semibold"
                    onClick={() => setAffirmationIndex((i) => i + 1)}
                  >
                    <RefreshCw className="h-4 w-4" aria-hidden="true" />
                    Next
                  </Button>
                  <Button
                    variant="ghost"
                    aria-label={favoriteRow ? "Remove from favourites" : "Add to favourites"}
                    className="h-11 rounded-2xl px-4"
                    disabled={favoriteMutation.isPending}
                    onClick={() =>
                      favoriteMutation.mutate({
                        affirmationId: currentAffirmation.id,
                        ...(favoriteRow ? { existingId: favoriteRow.id } : {}),
                      })
                    }
                  >
                    <Heart
                      className={`h-4 w-4 ${favoriteRow ? "fill-peach text-peach" : ""}`}
                      aria-hidden="true"
                    />
                  </Button>
                  <Button
                    variant="ghost"
                    aria-label="Copy affirmation"
                    className="h-11 rounded-2xl px-4"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(currentAffirmation.text);
                        toast.success("Affirmation copied");
                      } catch {
                        toast.error("Copying isn't available on this device.");
                      }
                    }}
                  >
                    <Copy className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </>
            ) : (
              <p className="text-sm text-muted-foreground">
                No affirmations in this category yet.
              </p>
            )}
          </SectionCard>
          {favorites.data?.length ? (
            <p className="mt-2 px-1 text-xs text-muted-foreground">
              {favorites.data.length} affirmation{favorites.data.length === 1 ? "" : "s"} saved to
              your favourites.
            </p>
          ) : null}
        </section>

        {/* Confidence journal */}
        <section>
          <h2 className="mb-3 font-heading text-base font-bold text-foreground">
            Confidence journal
          </h2>
          <SectionCard>
            <div className="flex flex-wrap gap-2">
              {CONFIDENCE_JOURNAL_CATEGORIES.map((category) => (
                <button
                  key={category}
                  type="button"
                  onClick={() => setEntryCategory(category)}
                  className={`rounded-full px-3 py-2 text-xs font-semibold transition-colors ${
                    entryCategory === category
                      ? "bg-sage text-primary-foreground"
                      : "bg-sage-soft text-secondary-foreground"
                  }`}
                >
                  {category}
                </button>
              ))}
            </div>
            <Textarea
              value={entryDraft}
              onChange={(e) => setEntryDraft(e.target.value)}
              rows={3}
              aria-label="Confidence journal entry"
              placeholder="e.g. I asked a question in class even though I felt nervous."
              className="mt-3 resize-none rounded-2xl text-base"
            />
            <Button
              onClick={() => addEntry.mutate()}
              disabled={!entryDraft.trim() || addEntry.isPending}
              className="mt-3 h-11 w-full rounded-2xl bg-gradient-primary font-heading text-sm font-bold"
            >
              {addEntry.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : null}
              Save entry
            </Button>
          </SectionCard>

          <div className="mt-3 space-y-3">
            {journal.isLoading ? (
              <LoadingCard label="Loading your entries…" />
            ) : journal.isError ? (
              <ErrorCard />
            ) : journal.data?.length ? (
              journal.data.map((entry) => (
                <SectionCard key={entry.id}>
                  <div className="flex items-start justify-between gap-2">
                    <span className="rounded-full bg-primary-soft px-3 py-1 text-xs font-semibold text-secondary-foreground">
                      {entry.category}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(entry.created_at).toLocaleDateString(undefined, {
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  </div>
                  {editingId === entry.id ? (
                    <>
                      <Textarea
                        value={editDraft}
                        onChange={(e) => setEditDraft(e.target.value)}
                        rows={3}
                        aria-label="Edit entry"
                        className="mt-3 resize-none rounded-2xl text-base"
                      />
                      <div className="mt-3 flex gap-2">
                        <Button
                          onClick={() => saveEdit.mutate(entry.id)}
                          disabled={!editDraft.trim() || saveEdit.isPending}
                          className="h-10 flex-1 rounded-2xl text-sm font-semibold"
                        >
                          Save
                        </Button>
                        <Button
                          variant="ghost"
                          onClick={() => setEditingId(null)}
                          className="h-10 rounded-2xl px-4 text-sm font-semibold"
                        >
                          Cancel
                        </Button>
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
                        {entry.content}
                      </p>
                      <div className="mt-3 flex gap-2">
                        <Button
                          variant="ghost"
                          aria-label="Edit entry"
                          className="h-9 rounded-xl px-3 text-xs font-semibold"
                          onClick={() => {
                            setEditingId(entry.id);
                            setEditDraft(entry.content);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          aria-label="Delete entry"
                          className="h-9 rounded-xl px-3 text-xs font-semibold text-destructive"
                          disabled={removeEntry.isPending}
                          onClick={() => removeEntry.mutate(entry.id)}
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Delete
                        </Button>
                      </div>
                    </>
                  )}
                </SectionCard>
              ))
            ) : (
              <SectionCard>
                <p className="text-sm text-muted-foreground">
                  No entries yet. Start with one small win from today.
                </p>
              </SectionCard>
            )}
          </div>
        </section>
      </div>
    </AppShell>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-primary-soft p-3">
      <p className="font-heading text-xl font-bold text-primary">{value}</p>
      <p className="mt-0.5 text-[11px] font-semibold text-muted-foreground">{label}</p>
    </div>
  );
}

function LoadingCard({ label }: { label: string }) {
  return (
    <SectionCard>
      <p className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        {label}
      </p>
    </SectionCard>
  );
}

function ErrorCard() {
  return (
    <SectionCard>
      <p className="text-sm text-muted-foreground">
        We couldn&apos;t load this right now. Please check your connection and try again.
      </p>
    </SectionCard>
  );
}
