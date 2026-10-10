import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { AppShell } from "@/components/mindlift/AppShell";
import { SectionCard } from "@/components/mindlift/SectionCard";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { JOURNAL_PROMPTS, saveJournalEntry } from "@/lib/journal";

export const Route = createFileRoute("/_authenticated/journal/new")({
  head: () => ({
    meta: [
      { title: "New entry — MindLift" },
      {
        name: "description",
        content: "Write a new private journal entry in MindLift, with optional guided prompts.",
      },
      { property: "og:title", content: "New entry — MindLift" },
      { property: "og:description", content: "Write freely or follow a gentle guided prompt." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: NewEntryPage,
});

function NewEntryPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [prompt, setPrompt] = useState<string | null>(null);
  const [content, setContent] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(analyze: boolean) {
    if (!user || !content.trim()) return;
    setSaving(true);
    try {
      const entry = await saveJournalEntry({ userId: user.id, content, prompt });
      await queryClient.invalidateQueries({ queryKey: ["journal"] });
      toast.success("Entry saved");
      navigate({
        to: "/journal/$entryId",
        params: { entryId: entry.id },
        search: { analyze },
      });
    } catch {
      toast.error("We couldn't save your entry. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell title="New entry" subtitle="Write as much or as little as you like">
      <div className="space-y-5">
        <SectionCard>
          <h2 className="font-heading text-base font-bold text-foreground">Guided prompts</h2>
          <p className="mt-1 text-sm text-muted-foreground">Optional — or just write freely.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {JOURNAL_PROMPTS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPrompt(prompt === p ? null : p)}
                className={`rounded-2xl px-3 py-2 text-left text-xs font-semibold transition-colors ${
                  prompt === p
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </SectionCard>

        <SectionCard>
          {prompt ? (
            <p className="mb-2 font-heading text-sm font-bold text-primary">{prompt}</p>
          ) : null}
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Today I've been feeling…"
            rows={10}
            className="min-h-48 resize-none rounded-2xl text-base"
            aria-label="Journal entry"
          />
        </SectionCard>

        <div className="space-y-3">
          <Button
            onClick={() => save(true)}
            disabled={saving || !content.trim()}
            className="h-12 w-full rounded-2xl bg-gradient-primary font-heading text-sm font-bold"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            Save & analyze with AI
          </Button>
          <Button
            variant="secondary"
            onClick={() => save(false)}
            disabled={saving || !content.trim()}
            className="h-12 w-full rounded-2xl font-heading text-sm font-bold"
          >
            Save entry
          </Button>
        </div>
      </div>
    </AppShell>
  );
}
