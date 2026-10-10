import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { AppShell } from "@/components/mindlift/AppShell";
import { SectionCard } from "@/components/mindlift/SectionCard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { MOOD_OPTIONS, MOOD_TAGS, saveMoodEntry } from "@/lib/mood";

export const Route = createFileRoute("/_authenticated/mood")({
  head: () => ({
    meta: [
      { title: "Mood check-in — MindLift" },
      {
        name: "description",
        content: "Check in with how you feel: pick a mood, a score out of ten and how it shows up.",
      },
      { property: "og:title", content: "Mood check-in — MindLift" },
      { property: "og:description", content: "Log how you feel right now in a few taps." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MoodPage,
});

function MoodPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [label, setLabel] = useState<string | null>(null);
  const [score, setScore] = useState(5);
  const [tags, setTags] = useState<string[]>([]);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  function pickMood(option: (typeof MOOD_OPTIONS)[number]) {
    setLabel(option.label);
    setScore(option.score);
  }

  function toggleTag(tag: string) {
    setTags((current) =>
      current.includes(tag) ? current.filter((t) => t !== tag) : [...current, tag],
    );
  }

  async function save() {
    if (!user || !label) return;
    setSaving(true);
    try {
      await saveMoodEntry({ userId: user.id, moodLabel: label, moodScore: score, moodTags: tags, note });
      await queryClient.invalidateQueries({ queryKey: ["mood"] });
      toast.success("Mood saved");
      navigate({ to: "/home" });
    } catch {
      toast.error("We couldn't save your mood. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell title="Mood check-in" subtitle="How are you feeling right now?">
      <div className="space-y-5">
        <SectionCard>
          <h2 className="font-heading text-base font-bold text-foreground">Pick your mood</h2>
          <div className="mt-4 flex justify-between gap-2">
            {MOOD_OPTIONS.map((option) => (
              <button
                key={option.label}
                type="button"
                onClick={() => pickMood(option)}
                aria-pressed={label === option.label}
                className={`flex min-h-16 flex-1 flex-col items-center gap-1 rounded-2xl px-1 py-2 transition-colors ${
                  label === option.label ? "bg-primary-soft" : "bg-muted"
                }`}
              >
                <span className="text-2xl">{option.emoji}</span>
                <span className="text-center text-[10px] font-semibold leading-tight text-foreground">
                  {option.label}
                </span>
              </button>
            ))}
          </div>
        </SectionCard>

        <SectionCard>
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-base font-bold text-foreground">Mood score</h2>
            <span className="font-heading text-lg font-bold text-primary">{score}/10</span>
          </div>
          <input
            type="range"
            min={1}
            max={10}
            step={1}
            value={score}
            onChange={(e) => setScore(Number(e.target.value))}
            aria-label="Mood score from 1 to 10"
            className="mt-4 h-2 w-full cursor-pointer appearance-none rounded-full bg-muted accent-primary"
          />
          <div className="mt-2 flex justify-between text-xs text-muted-foreground">
            <span>Low</span>
            <span>High</span>
          </div>
        </SectionCard>

        <SectionCard>
          <h2 className="font-heading text-base font-bold text-foreground">How does it show up?</h2>
          <p className="mt-1 text-sm text-muted-foreground">Choose any that fit.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {MOOD_TAGS.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => toggleTag(tag)}
                aria-pressed={tags.includes(tag)}
                className={`min-h-10 rounded-2xl px-3 py-2 text-xs font-semibold transition-colors ${
                  tags.includes(tag)
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {tag}
              </button>
            ))}
          </div>
        </SectionCard>

        <SectionCard>
          <h2 className="font-heading text-base font-bold text-foreground">Note (optional)</h2>
          <Textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Anything you'd like to remember about today?"
            rows={4}
            className="mt-3 resize-none rounded-2xl text-base"
            aria-label="Optional mood note"
          />
        </SectionCard>

        <Button
          onClick={save}
          disabled={saving || !label}
          className="h-12 w-full rounded-2xl bg-gradient-primary font-heading text-sm font-bold"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
          Save Mood
        </Button>
      </div>
    </AppShell>
  );
}
