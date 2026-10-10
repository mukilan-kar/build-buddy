import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { AppShell } from "@/components/mindlift/AppShell";
import { SectionCard } from "@/components/mindlift/SectionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import { createGoal, GOAL_CATEGORIES } from "@/lib/goals";
import { refineGoalWithAi } from "@/lib/goal-ai.functions";

export const Route = createFileRoute("/_authenticated/grow/goals/new")({
  head: () => ({
    meta: [
      { title: "New Goal — MindLift" },
      {
        name: "description",
        content: "Create a personal growth goal with milestones, and refine it with gentle AI help.",
      },
      { property: "og:title", content: "New Goal — MindLift" },
      { property: "og:description", content: "Set a clear, kind goal you can actually keep." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NewGoalPage,
});

type Suggestion = { title: string; description: string; milestones: string[] };

function NewGoalPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const refine = useServerFn(refineGoalWithAi);

  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("Emotional Health");
  const [dueDate, setDueDate] = useState("");
  const [milestones, setMilestones] = useState<string[]>([""]);

  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);

  const refineMutation = useMutation({
    mutationFn: async () => refine({ data: { title, description, category } }),
    onMutate: () => {
      setAiError(null);
      setSuggestion(null);
    },
    onSuccess: (result) => {
      if (result.ok) {
        setSuggestion(result.suggestion);
      } else {
        setAiError(
          result.reason === "busy"
            ? "Our helper is a little busy right now. You can keep writing your goal yourself."
            : "We couldn't get a suggestion right now. Your goal works perfectly without it.",
        );
      }
    },
    onError: () =>
      setAiError("We couldn't reach our helper. You can still write and save your goal."),
  });

  const saveGoal = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("no user");
      return createGoal(user.id, {
        title,
        description,
        category,
        due_date: dueDate || null,
        milestones,
      });
    },
    onSuccess: async (goal) => {
      await queryClient.invalidateQueries({ queryKey: ["goals"] });
      await queryClient.invalidateQueries({ queryKey: ["goal-milestones"] });
      toast.success("Goal created");
      void navigate({ to: "/grow/goals/$goalId", params: { goalId: goal.id } });
    },
    onError: () => toast.error("We couldn't save your goal. Please try again."),
  });

  const applySuggestion = (mode: "accept" | "edit") => {
    if (!suggestion) return;
    setTitle(suggestion.title);
    setDescription(suggestion.description);
    if (suggestion.milestones.length) {
      setMilestones((prev) => {
        const existing = prev.map((m) => m.trim()).filter(Boolean);
        return [...existing, ...suggestion.milestones];
      });
    }
    setSuggestion(null);
    toast.success(mode === "accept" ? "Suggestion applied" : "Suggestion copied in — edit freely");
  };

  return (
    <AppShell title="New Goal" subtitle="What would you like to work on?">
      <div className="space-y-5">
        <SectionCard>
          <label className="font-heading text-sm font-bold text-foreground" htmlFor="goal-title">
            Goal title
          </label>
          <Input
            id="goal-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Improve my communication with friends"
            className="mt-2 h-12 rounded-2xl text-base"
          />

          <label
            className="mt-4 block font-heading text-sm font-bold text-foreground"
            htmlFor="goal-desc"
          >
            Description
          </label>
          <Textarea
            id="goal-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Why does this matter to you?"
            rows={3}
            className="mt-2 resize-none rounded-2xl text-base"
          />

          <p className="mt-4 font-heading text-sm font-bold text-foreground">Category</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {GOAL_CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategory(c)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors ${
                  category === c
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <label
            className="mt-4 block font-heading text-sm font-bold text-foreground"
            htmlFor="goal-due"
          >
            Due date (optional)
          </label>
          <Input
            id="goal-due"
            type="date"
            value={dueDate}
            onChange={(e) => setDueDate(e.target.value)}
            className="mt-2 h-12 rounded-2xl text-base"
          />
        </SectionCard>

        <SectionCard>
          <h2 className="font-heading text-base font-bold text-foreground">Need a hand?</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Turn a broad wish into a clearer, doable goal. This is friendly guidance, not advice
            about your health.
          </p>
          <Button
            variant="outline"
            disabled={!title.trim() || refineMutation.isPending}
            onClick={() => refineMutation.mutate()}
            className="mt-3 h-11 w-full rounded-2xl text-sm font-semibold"
          >
            {refineMutation.isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Sparkles className="h-4 w-4" aria-hidden="true" />
            )}
            {refineMutation.isPending ? "Thinking…" : "Help me refine this goal"}
          </Button>

          {aiError ? (
            <div className="mt-3 rounded-2xl bg-muted p-3">
              <p className="text-sm text-muted-foreground">{aiError}</p>
              <Button
                variant="ghost"
                onClick={() => refineMutation.mutate()}
                className="mt-2 h-9 rounded-2xl px-4 text-sm font-semibold"
              >
                Retry
              </Button>
            </div>
          ) : null}

          {suggestion ? (
            <div className="mt-3 rounded-2xl bg-primary-soft p-4">
              <p className="font-heading text-sm font-bold text-foreground">{suggestion.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-foreground/80">
                {suggestion.description}
              </p>
              {suggestion.milestones.length ? (
                <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-foreground/80">
                  {suggestion.milestones.map((m) => (
                    <li key={m}>{m}</li>
                  ))}
                </ul>
              ) : null}
              <div className="mt-3 flex gap-2">
                <Button
                  onClick={() => applySuggestion("accept")}
                  className="h-10 flex-1 rounded-2xl bg-gradient-primary text-sm font-bold"
                >
                  Accept
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => applySuggestion("edit")}
                  className="h-10 rounded-2xl px-4 text-sm font-semibold"
                >
                  Use & edit
                </Button>
              </div>
            </div>
          ) : null}
        </SectionCard>

        <SectionCard>
          <h2 className="font-heading text-base font-bold text-foreground">
            Milestones (optional)
          </h2>
          <div className="mt-3 space-y-2">
            {milestones.map((m, index) => (
              <div key={index} className="flex items-center gap-2">
                <Input
                  value={m}
                  onChange={(e) =>
                    setMilestones((prev) =>
                      prev.map((item, i) => (i === index ? e.target.value : item)),
                    )
                  }
                  placeholder={`Step ${index + 1}`}
                  aria-label={`Milestone ${index + 1}`}
                  className="h-11 rounded-2xl text-base"
                />
                <button
                  type="button"
                  aria-label="Remove milestone"
                  onClick={() => setMilestones((prev) => prev.filter((_, i) => i !== index))}
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-muted-foreground active:scale-95"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ))}
          </div>
          <Button
            variant="ghost"
            onClick={() => setMilestones((prev) => [...prev, ""])}
            className="mt-2 h-10 rounded-2xl px-4 text-sm font-semibold"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add milestone
          </Button>
        </SectionCard>

        <Button
          onClick={() => saveGoal.mutate()}
          disabled={!title.trim() || saveGoal.isPending}
          className="h-12 w-full rounded-2xl bg-gradient-primary font-heading text-sm font-bold"
        >
          {saveGoal.isPending ? (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          ) : null}
          Save Goal
        </Button>
      </div>
    </AppShell>
  );
}
