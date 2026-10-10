import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2, Sparkles, Trash2 } from "lucide-react";
import { AppShell } from "@/components/mindlift/AppShell";
import { SectionCard } from "@/components/mindlift/SectionCard";
import { Button } from "@/components/ui/button";
import {
  FALLBACK_SUGGESTION,
  deleteJournalEntry,
  journalEntryQueryOptions,
  type NlpAnalysis,
} from "@/lib/journal";
import { analyzeJournalEntry } from "@/lib/journal-ai.functions";

type EntrySearch = { analyze?: boolean };

export const Route = createFileRoute("/_authenticated/journal/$entryId")({
  validateSearch: (search: Record<string, unknown>): EntrySearch => ({
    analyze: search["analyze"] === true || search["analyze"] === "true",
  }),
  head: () => ({
    meta: [
      { title: "Journal entry — MindLift" },
      {
        name: "description",
        content: "Read your private journal entry and its supportive MindLift wellness insight.",
      },
      { property: "og:title", content: "Journal entry — MindLift" },
      { property: "og:description", content: "Your entry and its MindLift wellness insight." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: EntryPage,
});

const FRIENDLY_ERRORS: Record<string, string> = {
  busy: "Our reflection assistant is a little busy right now. Your entry is saved — try again in a moment.",
  unavailable: "AI reflection isn't available right now. Your entry is safely saved.",
  empty: "The reflection came back empty. Your entry is saved — you can try again.",
  invalid: "We couldn't read the reflection properly. Your entry is saved — please try again.",
  not_found: "We couldn't find this entry.",
  failed: "We couldn't complete the reflection just now. Your entry is safely saved.",
};

function EntryPage() {
  const { entryId } = Route.useParams();
  const { analyze } = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: entry, isLoading } = useQuery(journalEntryQueryOptions(entryId));
  const [analyzing, setAnalyzing] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [autoRan, setAutoRan] = useState(false);

  const analysis: NlpAnalysis | undefined = entry?.nlp_analysis?.[0];

  async function runAnalysis() {
    setAnalyzing(true);
    setFailure(null);
    try {
      const result = await analyzeJournalEntry({ data: { journalId: entryId } });
      if (result.ok) {
        await queryClient.invalidateQueries({ queryKey: ["journal"] });
      } else {
        setFailure(FRIENDLY_ERRORS[result.reason] ?? FRIENDLY_ERRORS["failed"]!);
      }
    } catch {
      setFailure(FRIENDLY_ERRORS["failed"]!);
    } finally {
      setAnalyzing(false);
    }
  }

  useEffect(() => {
    if (analyze && entry && !analysis && !autoRan) {
      setAutoRan(true);
      void runAnalysis();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analyze, entry, analysis, autoRan]);

  async function remove() {
    try {
      await deleteJournalEntry(entryId);
      await queryClient.invalidateQueries({ queryKey: ["journal"] });
      toast.success("Entry deleted");
      navigate({ to: "/journal" });
    } catch {
      toast.error("We couldn't delete this entry. Please try again.");
    }
  }

  return (
    <AppShell title="Your entry" subtitle="Private and only visible to you">
      {isLoading ? (
        <SectionCard className="text-center text-sm text-muted-foreground">Loading…</SectionCard>
      ) : !entry ? (
        <SectionCard className="text-center text-sm text-muted-foreground">
          This entry is no longer available.
        </SectionCard>
      ) : (
        <div className="space-y-5">
          <SectionCard>
            <p className="text-xs font-medium text-muted-foreground">
              {new Date(entry.created_at).toLocaleString()}
            </p>
            {entry.prompt ? (
              <p className="mt-2 font-heading text-sm font-bold text-primary">{entry.prompt}</p>
            ) : null}
            <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
              {entry.content}
            </p>
          </SectionCard>

          {analyzing ? (
            <SectionCard className="text-center">
              <Loader2 className="mx-auto h-6 w-6 animate-spin text-primary" aria-hidden="true" />
              <p className="mt-3 text-sm text-muted-foreground">
                Reading your words with care… this takes a few seconds.
              </p>
            </SectionCard>
          ) : analysis ? (
            <SectionCard className="space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" aria-hidden="true" />
                <h2 className="font-heading text-lg font-bold text-foreground">
                  Your MindLift Insight
                </h2>
              </div>

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  General sentiment
                </p>
                <p className="mt-1 inline-flex rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-primary">
                  {analysis.sentiment}
                </p>
              </div>

              {analysis.emotional_patterns?.length ? (
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Possible emotional patterns
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {analysis.emotional_patterns.map((p) => (
                      <span
                        key={p}
                        className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-foreground"
                      >
                        {p}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}

              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  What we noticed
                </p>
                <p className="mt-1 text-sm leading-relaxed text-foreground">
                  {analysis.supportive_observation}
                </p>
              </div>

              <div className="rounded-2xl bg-sage-soft p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  Personalized suggestion
                </p>
                <p className="mt-1 text-sm leading-relaxed text-foreground">
                  {analysis.recommendation}
                </p>
              </div>

              <div className="rounded-2xl bg-gradient-peach p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-peach-foreground/80">
                  Affirmation
                </p>
                <p className="mt-1 font-heading text-sm font-bold text-peach-foreground">
                  “{analysis.affirmation}”
                </p>
              </div>

              <p className="text-[11px] leading-relaxed text-muted-foreground">
                This is a general wellness reflection, not a medical or clinical assessment. If
                things feel heavy, talking to someone you trust or a qualified professional can
                help.
              </p>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <Link
                  to="/journal"
                  className="flex h-11 items-center justify-center rounded-2xl bg-muted text-sm font-semibold text-foreground"
                >
                  Back to Journal
                </Link>
                <Link
                  to="/home"
                  className="flex h-11 items-center justify-center rounded-2xl bg-gradient-primary text-sm font-semibold text-primary-foreground"
                >
                  Go to Home
                </Link>
              </div>
            </SectionCard>
          ) : (
            <SectionCard className="space-y-3">
              {failure ? (
                <>
                  <p className="text-sm leading-relaxed text-foreground">{failure}</p>
                  <div className="rounded-2xl bg-sage-soft p-4 text-sm leading-relaxed text-foreground">
                    {FALLBACK_SUGGESTION}
                  </div>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  Want a gentle reflection on what you wrote?
                </p>
              )}
              <Button
                onClick={runAnalysis}
                className="h-12 w-full rounded-2xl bg-gradient-primary font-heading text-sm font-bold"
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                {failure ? "Try analysis again" : "Analyze with AI"}
              </Button>
            </SectionCard>
          )}

          <button
            type="button"
            onClick={remove}
            className="mx-auto flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-semibold text-destructive"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Delete entry
          </button>
        </div>
      )}
    </AppShell>
  );
}
