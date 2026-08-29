import { supabase } from "@/integrations/supabase/client";

export type QuickNote = {
  id: string;
  user_id: string;
  content: string;
  completed: boolean;
  created_at: string;
  updated_at: string;
};

export function quickNotesQueryOptions(userId: string | undefined) {
  return {
    queryKey: ["quick-notes", userId] as const,
    enabled: Boolean(userId),
    queryFn: async (): Promise<QuickNote[]> => {
      if (!userId) return [];
      const { data, error } = await supabase
        .from("quick_notes")
        .select("*")
        .order("completed", { ascending: true })
        .order("created_at", { ascending: false });
      if (error) throw error;
      return (data ?? []) as QuickNote[];
    },
  };
}

export async function createQuickNote(userId: string, content: string) {
  const { data, error } = await supabase
    .from("quick_notes")
    .insert({ user_id: userId, content: content.trim() })
    .select()
    .single();
  if (error) throw error;
  return data as QuickNote;
}

export async function updateQuickNote(
  id: string,
  patch: { content?: string; completed?: boolean },
) {
  const { error } = await supabase.from("quick_notes").update(patch).eq("id", id);
  if (error) throw error;
}

export async function deleteQuickNote(id: string) {
  const { error } = await supabase.from("quick_notes").delete().eq("id", id);
  if (error) throw error;
}
