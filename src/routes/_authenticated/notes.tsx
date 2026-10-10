import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Check, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { AppShell } from "@/components/mindlift/AppShell";
import { SectionCard } from "@/components/mindlift/SectionCard";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/hooks/use-auth";
import {
  createQuickNote,
  deleteQuickNote,
  quickNotesQueryOptions,
  updateQuickNote,
} from "@/lib/quick-notes";

export const Route = createFileRoute("/_authenticated/notes")({
  head: () => ({
    meta: [
      { title: "Things to Remember — MindLift" },
      {
        name: "description",
        content: "Save quick reminders and small tasks you want to come back to later.",
      },
      { property: "og:title", content: "Things to Remember — MindLift" },
      { property: "og:description", content: "Quick notes and reminders, kept private to you." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NotesPage,
});

function formatWhen(iso: string) {
  return new Date(iso).toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function NotesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const {
    data: notes,
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery(quickNotesQueryOptions(user?.id));

  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ["quick-notes"] });

  const addNote = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("no user");
      return createQuickNote(user.id, draft);
    },
    onSuccess: async () => {
      setDraft("");
      setAdding(false);
      await invalidate();
      toast.success("Note saved");
    },
    onError: () => toast.error("We couldn't save your note. Please try again."),
  });

  const saveEdit = useMutation({
    mutationFn: async (id: string) => updateQuickNote(id, { content: editDraft.trim() }),
    onSuccess: async () => {
      setEditingId(null);
      await invalidate();
      toast.success("Note updated");
    },
    onError: () => toast.error("We couldn't update your note."),
  });

  const toggleDone = useMutation({
    mutationFn: async (input: { id: string; completed: boolean }) =>
      updateQuickNote(input.id, { completed: input.completed }),
    onSuccess: invalidate,
    onError: () => toast.error("We couldn't update your note."),
  });

  const removeNote = useMutation({
    mutationFn: async (id: string) => deleteQuickNote(id),
    onSuccess: async () => {
      await invalidate();
      toast.success("Note deleted");
    },
    onError: () => toast.error("We couldn't delete your note."),
  });

  const active = notes?.filter((n) => !n.completed) ?? [];
  const done = notes?.filter((n) => n.completed) ?? [];

  return (
    <AppShell title="Things to Remember" subtitle="Little reminders, kept in one place">
      <div className="space-y-5">
        {adding ? (
          <SectionCard>
            <h2 className="font-heading text-base font-bold text-foreground">Add a quick note</h2>
            <Textarea
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="e.g. Submit project report on Friday"
              rows={3}
              autoFocus
              aria-label="Note text"
              className="mt-3 resize-none rounded-2xl text-base"
            />
            <div className="mt-3 flex gap-2">
              <Button
                onClick={() => addNote.mutate()}
                disabled={!draft.trim() || addNote.isPending}
                className="h-11 flex-1 rounded-2xl bg-gradient-primary font-heading text-sm font-bold"
              >
                {addNote.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : null}
                Save Note
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  setAdding(false);
                  setDraft("");
                }}
                className="h-11 rounded-2xl px-5 text-sm font-semibold"
              >
                Cancel
              </Button>
            </div>
          </SectionCard>
        ) : (
          <Button
            onClick={() => setAdding(true)}
            className="h-12 w-full rounded-2xl bg-gradient-primary font-heading text-sm font-bold"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Quick Note
          </Button>
        )}

        {isLoading ? (
          <SectionCard>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              Loading your notes…
            </p>
          </SectionCard>
        ) : isError ? (
          <SectionCard>
            <p className="text-sm text-muted-foreground">
              We couldn't reach your notes right now. Check your connection and try again in a
              moment.
            </p>
            <Button
              variant="outline"
              onClick={() => void refetch()}
              disabled={isFetching}
              className="mt-3 h-10 rounded-xl"
            >
              {isFetching ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
              Try again
            </Button>
          </SectionCard>
        ) : notes && notes.length === 0 ? (
          <SectionCard className="text-center">
            <h2 className="font-heading text-base font-bold text-foreground">
              Nothing to remember yet.
            </h2>
          </SectionCard>
        ) : (
          <div className="space-y-4">
            {active.length ? (
              <div className="space-y-3">
                {active.map((note) => (
                  <SectionCard key={note.id}>
                    {editingId === note.id ? (
                      <div>
                        <Textarea
                          value={editDraft}
                          onChange={(e) => setEditDraft(e.target.value)}
                          rows={3}
                          aria-label="Edit note"
                          className="resize-none rounded-2xl text-base"
                        />
                        <div className="mt-3 flex gap-2">
                          <Button
                            onClick={() => saveEdit.mutate(note.id)}
                            disabled={!editDraft.trim() || saveEdit.isPending}
                            className="h-10 flex-1 rounded-2xl bg-gradient-primary text-sm font-bold"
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
                      </div>
                    ) : (
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          aria-label="Mark as completed"
                          onClick={() => toggleDone.mutate({ id: note.id, completed: true })}
                          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground transition-colors active:scale-95"
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                        </button>
                        <div className="min-w-0 flex-1">
                          <p className="whitespace-pre-wrap break-words text-sm text-foreground">
                            {note.content}
                          </p>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {formatWhen(note.created_at)}
                          </p>
                        </div>
                        <div className="flex shrink-0 gap-1">
                          <button
                            type="button"
                            aria-label="Edit note"
                            onClick={() => {
                              setEditingId(note.id);
                              setEditDraft(note.content);
                            }}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground active:scale-95"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label="Delete note"
                            onClick={() => removeNote.mutate(note.id)}
                            className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground active:scale-95"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    )}
                  </SectionCard>
                ))}
              </div>
            ) : null}

            {done.length ? (
              <div className="space-y-3">
                <h2 className="font-heading text-sm font-bold text-muted-foreground">Completed</h2>
                {done.map((note) => (
                  <div
                    key={note.id}
                    className="flex items-start gap-3 rounded-3xl bg-muted/60 p-4"
                  >
                    <button
                      type="button"
                      aria-label="Mark as active"
                      onClick={() => toggleDone.mutate({ id: note.id, completed: false })}
                      className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sage/20 text-sage active:scale-95"
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <div className="min-w-0 flex-1">
                      <p className="whitespace-pre-wrap break-words text-sm text-muted-foreground line-through">
                        {note.content}
                      </p>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {formatWhen(note.created_at)} · Completed
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Delete note"
                      onClick={() => removeNote.mutate(note.id)}
                      className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-muted-foreground active:scale-95"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>
        )}
      </div>
    </AppShell>
  );
}
