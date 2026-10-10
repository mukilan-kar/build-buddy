import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, Loader2, PartyPopper, Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/mindlift/AppShell";
import { SectionCard } from "@/components/mindlift/SectionCard";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import {
  addCheckin,
  addMilestone,
  calcGoalProgress,
  checkinsQueryOptions,
  deleteCheckin,
  deleteGoal,
  deleteMilestone,
  formatDueDate,
  goalQueryOptions,
  GOAL_CATEGORIES,
  milestonesQueryOptions,
  updateGoal,
  updateMilestone,
} from "@/lib/goals";

export const Route = createFileRoute("/_authenticated/grow/goals/$goalId")({
  head: () => ({
    meta: [
      { title: "Goal Detail — MindLift" },
      {
        name: "description",
        content: "Track milestones, add check-ins and see real progress on your personal goal.",
      },
      { property: "og:title", content: "Goal Detail — MindLift" },
      { property: "og:description", content: "Your milestones, check-ins and progress in one place." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: GoalDetailPage,
});

function GoalDetailPage() {
  const { goalId } = Route.useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const goalQuery = useQuery(goalQueryOptions(goalId, user?.id));
  const milestonesQuery = useQuery(milestonesQueryOptions(goalId, user?.id));
  const checkinsQuery = useQuery(checkinsQueryOptions(goalId, user?.id));

  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [editCategory, setEditCategory] = useState("Other");
  const [editDue, setEditDue] = useState("");

  const [newMilestone, setNewMilestone] = useState("");
  const [editingMilestoneId, setEditingMilestoneId] = useState<string | null>(null);
  const [milestoneDraft, setMilestoneDraft] = useState("");

  const [checkinNote, setCheckinNote] = useState("");
  const [checkinValue, setCheckinValue] = useState("");

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["goal", goalId] });
    await queryClient.invalidateQueries({ queryKey: ["goals"] });
    await queryClient.invalidateQueries({ queryKey: ["goal-milestones"] });
    await queryClient.invalidateQueries({ queryKey: ["goal-checkins", goalId] });
  };

  const goal = goalQuery.data;
  const milestones = milestonesQuery.data ?? [];
  const checkins = checkinsQuery.data ?? [];

  const saveEdits = useMutation({
    mutationFn: async () =>
      updateGoal(goalId, {
        title: editTitle.trim(),
        description: editDescription.trim(),
        category: editCategory,
        due_date: editDue || null,
      }),
    onSuccess: async () => {
      setEditing(false);
      await invalidate();
      toast.success("Goal updated");
    },
    onError: () => toast.error("We couldn't update your goal."),
  });

  const setStatus = useMutation({
    mutationFn: async (status: string) => updateGoal(goalId, { status }),
    onSuccess: async (_d, status) => {
      await invalidate();
      toast.success(status === "completed" ? "Goal completed. Well done!" : "Goal reopened");
    },
    onError: () => toast.error("We couldn't update your goal."),
  });

  const removeGoal = useMutation({
    mutationFn: async () => deleteGoal(goalId),
    onSuccess: async () => {
      await invalidate();
      toast.success("Goal deleted");
      void navigate({ to: "/grow/goals" });
    },
    onError: () => toast.error("We couldn't delete your goal."),
  });

  const createMilestone = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("no user");
      return addMilestone(user.id, goalId, newMilestone, milestones.length);
    },
    onSuccess: async () => {
      setNewMilestone("");
      await invalidate();
    },
    onError: () => toast.error("We couldn't add that milestone."),
  });

  const editMilestone = useMutation({
    mutationFn: async (id: string) => updateMilestone(id, { title: milestoneDraft.trim() }),
    onSuccess: async () => {
      setEditingMilestoneId(null);
      await invalidate();
    },
    onError: () => toast.error("We couldn't update that milestone."),
  });

  const toggleMilestone = useMutation({
    mutationFn: async (input: { id: string; completed: boolean }) =>
      updateMilestone(input.id, { completed: input.completed }),
    onSuccess: invalidate,
    onError: () => toast.error("We couldn't update that milestone."),
  });

  const removeMilestone = useMutation({
    mutationFn: async (id: string) => deleteMilestone(id),
    onSuccess: invalidate,
    onError: () => toast.error("We couldn't remove that milestone."),
  });

  const createCheckin = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("no user");
      const parsed = checkinValue.trim() === "" ? null : Number(checkinValue);
      return addCheckin(
        user.id,
        goalId,
        checkinNote,
        parsed === null || Number.isNaN(parsed) ? null : Math.max(0, Math.min(100, parsed)),
      );
    },
    onSuccess: async () => {
      setCheckinNote("");
      setCheckinValue("");
      await invalidate();
      toast.success("Check-in saved");
    },
    onError: () => toast.error("We couldn't save your check-in."),
  });

  const removeCheckin = useMutation({
    mutationFn: async (id: string) => deleteCheckin(id),
    onSuccess: invalidate,
    onError: () => toast.error("We couldn't delete that check-in."),
  });

  if (goalQuery.isLoading) {
    return (
      <AppShell title="Goal" subtitle="Loading">
        <SectionCard>
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            Loading your goal…
          </p>
        </SectionCard>
      </AppShell>
    );
  }

  if (goalQuery.isError) {
    return (
      <AppShell title="Goal" subtitle="Something went wrong">
        <SectionCard>
          <p className="text-sm text-muted-foreground">
            We couldn't load this goal. Check your connection and try again.
          </p>
          <Button
            variant="outline"
            onClick={() => void goalQuery.refetch()}
            className="mt-3 h-10 rounded-2xl text-sm font-semibold"
          >
            Retry
          </Button>
        </SectionCard>
      </AppShell>
    );
  }

  if (!goal) {
    return (
      <AppShell title="Goal" subtitle="Not found">
        <SectionCard className="text-center">
          <p className="text-sm text-muted-foreground">This goal is no longer available.</p>
          <Button
            onClick={() => void navigate({ to: "/grow/goals" })}
            className="mt-3 h-11 rounded-2xl bg-gradient-primary text-sm font-bold"
          >
            Back to Goals
          </Button>
        </SectionCard>
      </AppShell>
    );
  }

  const latestValue = checkins.find((c) => c.progress_value !== null)?.progress_value ?? null;
  const progress = calcGoalProgress(goal, milestones, latestValue);
  const allMilestonesDone = milestones.length > 0 && progress.done === milestones.length;

  return (
    <AppShell title={goal.title} subtitle={goal.category}>
      <div className="space-y-5">
        {goal.status === "completed" ? (
          <SectionCard className="text-center">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-sage-soft text-sage">
              <PartyPopper className="h-5 w-5" aria-hidden="true" />
            </span>
            <h2 className="mt-3 font-heading text-base font-bold text-foreground">
              Goal completed
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              That took real effort. Take a moment to enjoy it.
            </p>
            <Button
              variant="ghost"
              onClick={() => setStatus.mutate("active")}
              className="mt-3 h-10 rounded-2xl px-4 text-sm font-semibold"
            >
              Reopen goal
            </Button>
          </SectionCard>
        ) : null}

        <SectionCard>
          {editing ? (
            <div className="space-y-3">
              <Input
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                aria-label="Goal title"
                className="h-12 rounded-2xl text-base"
              />
              <Textarea
                value={editDescription}
                onChange={(e) => setEditDescription(e.target.value)}
                rows={3}
                aria-label="Goal description"
                className="resize-none rounded-2xl text-base"
              />
              <div className="flex flex-wrap gap-2">
                {GOAL_CATEGORIES.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setEditCategory(c)}
                    className={`rounded-full px-4 py-2 text-xs font-semibold ${
                      editCategory === c
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
              <Input
                type="date"
                value={editDue}
                onChange={(e) => setEditDue(e.target.value)}
                aria-label="Due date"
                className="h-12 rounded-2xl text-base"
              />
              <div className="flex gap-2">
                <Button
                  onClick={() => saveEdits.mutate()}
                  disabled={!editTitle.trim() || saveEdits.isPending}
                  className="h-11 flex-1 rounded-2xl bg-gradient-primary text-sm font-bold"
                >
                  Save changes
                </Button>
                <Button
                  variant="ghost"
                  onClick={() => setEditing(false)}
                  className="h-11 rounded-2xl px-4 text-sm font-semibold"
                >
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <>
              {goal.description ? (
                <p className="text-sm leading-relaxed text-muted-foreground">{goal.description}</p>
              ) : null}
              <p className="mt-2 text-xs text-muted-foreground">
                Due: {formatDueDate(goal.due_date)}
              </p>

              <div className="mt-4">
                <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-gradient-primary transition-all"
                    style={{ width: `${progress.percent}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  {progress.total > 0
                    ? `${progress.done} of ${progress.total} milestones done · ${progress.percent}%`
                    : progress.source === "checkin"
                      ? `${progress.percent}% from your latest check-in`
                      : "No progress recorded yet"}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  onClick={() => {
                    setEditTitle(goal.title);
                    setEditDescription(goal.description);
                    setEditCategory(goal.category);
                    setEditDue(goal.due_date ?? "");
                    setEditing(true);
                  }}
                  className="h-10 rounded-2xl text-sm font-semibold"
                >
                  Edit goal
                </Button>
                {goal.status !== "completed" ? (
                  <Button
                    onClick={() => setStatus.mutate("completed")}
                    className="h-10 rounded-2xl bg-gradient-primary text-sm font-bold"
                  >
                    Mark completed
                  </Button>
                ) : null}
                <Button
                  variant="ghost"
                  onClick={() => removeGoal.mutate()}
                  className="h-10 rounded-2xl px-4 text-sm font-semibold text-destructive"
                >
                  Delete
                </Button>
              </div>

              {allMilestonesDone && goal.status !== "completed" ? (
                <p className="mt-3 rounded-2xl bg-sage-soft p-3 text-sm text-sage">
                  Every milestone is done — you can mark this goal completed.
                </p>
              ) : null}
            </>
          )}
        </SectionCard>

        <SectionCard>
          <h2 className="font-heading text-base font-bold text-foreground">Milestones</h2>
          {milestonesQuery.isLoading ? (
            <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Loading…
            </p>
          ) : milestones.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">
              No milestones yet. Add a small first step below.
            </p>
          ) : (
            <ul className="mt-3 space-y-2">
              {milestones.map((m) => (
                <li key={m.id} className="flex items-start gap-3">
                  <button
                    type="button"
                    aria-label={m.completed ? "Mark milestone incomplete" : "Mark milestone complete"}
                    onClick={() => toggleMilestone.mutate({ id: m.id, completed: !m.completed })}
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full active:scale-95 ${
                      m.completed ? "bg-sage/20 text-sage" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <div className="min-w-0 flex-1">
                    {editingMilestoneId === m.id ? (
                      <div className="flex gap-2">
                        <Input
                          value={milestoneDraft}
                          onChange={(e) => setMilestoneDraft(e.target.value)}
                          aria-label="Edit milestone"
                          className="h-10 rounded-2xl text-base"
                        />
                        <Button
                          onClick={() => editMilestone.mutate(m.id)}
                          disabled={!milestoneDraft.trim()}
                          className="h-10 rounded-2xl bg-gradient-primary px-4 text-sm font-bold"
                        >
                          Save
                        </Button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingMilestoneId(m.id);
                          setMilestoneDraft(m.title);
                        }}
                        className="text-left text-sm text-foreground"
                      >
                        <span className={m.completed ? "text-muted-foreground line-through" : ""}>
                          {m.title}
                        </span>
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    aria-label="Delete milestone"
                    onClick={() => removeMilestone.mutate(m.id)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground active:scale-95"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="mt-3 flex gap-2">
            <Input
              value={newMilestone}
              onChange={(e) => setNewMilestone(e.target.value)}
              placeholder="Add a milestone"
              aria-label="New milestone"
              className="h-11 rounded-2xl text-base"
            />
            <Button
              onClick={() => createMilestone.mutate()}
              disabled={!newMilestone.trim() || createMilestone.isPending}
              className="h-11 shrink-0 rounded-2xl bg-gradient-primary px-4 text-sm font-bold"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add
            </Button>
          </div>
        </SectionCard>

        <SectionCard>
          <h2 className="font-heading text-base font-bold text-foreground">Check-ins</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Note how it's going. Add a progress number (0–100) if it helps.
          </p>
          <Textarea
            value={checkinNote}
            onChange={(e) => setCheckinNote(e.target.value)}
            rows={2}
            placeholder="e.g. Spoke up once in class today"
            aria-label="Check-in note"
            className="mt-3 resize-none rounded-2xl text-base"
          />
          <div className="mt-2 flex gap-2">
            <Input
              type="number"
              min={0}
              max={100}
              value={checkinValue}
              onChange={(e) => setCheckinValue(e.target.value)}
              placeholder="Progress %"
              aria-label="Progress value"
              className="h-11 rounded-2xl text-base"
            />
            <Button
              onClick={() => createCheckin.mutate()}
              disabled={(!checkinNote.trim() && !checkinValue.trim()) || createCheckin.isPending}
              className="h-11 shrink-0 rounded-2xl bg-gradient-primary px-4 text-sm font-bold"
            >
              {createCheckin.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : null}
              Save
            </Button>
          </div>

          {checkinsQuery.isLoading ? (
            <p className="mt-3 text-sm text-muted-foreground">Loading check-ins…</p>
          ) : checkins.length === 0 ? (
            <p className="mt-3 text-sm text-muted-foreground">No check-ins yet.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {checkins.map((c) => (
                <li key={c.id} className="flex items-start gap-3 rounded-2xl bg-muted/60 p-3">
                  <div className="min-w-0 flex-1">
                    {c.note ? (
                      <p className="whitespace-pre-wrap break-words text-sm text-foreground">
                        {c.note}
                      </p>
                    ) : null}
                    <p className="mt-1 text-xs text-muted-foreground">
                      {new Date(c.created_at).toLocaleString(undefined, {
                        day: "numeric",
                        month: "short",
                        hour: "numeric",
                        minute: "2-digit",
                      })}
                      {c.progress_value !== null ? ` · ${c.progress_value}%` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete check-in"
                    onClick={() => removeCheckin.mutate(c.id)}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground active:scale-95"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>
    </AppShell>
  );
}
