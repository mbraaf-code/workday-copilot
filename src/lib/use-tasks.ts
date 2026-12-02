import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { Priority, Task } from "@/lib/planner-types";

type Row = { id: string; title: string; deadline: string; priority: string; duration: number; done: boolean };
const toTask = (r: Row): Task => ({ ...r, priority: r.priority as Priority });

/** Tasks for the signed-in user, stored in the online database. */
export function useTasks(userId: string | null) {
  const qc = useQueryClient();
  const key = ["tasks", userId];
  const query = useQuery({
    queryKey: key,
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase.from("tasks").select("id,title,deadline,priority,duration,done").order("created_at");
      if (error) throw error;
      return (data ?? []).map(toTask);
    },
  });
  const setLocal = (fn: (t: Task[]) => Task[]) => qc.setQueryData<Task[]>(key, (old) => fn(old ?? []));
  const onError = () => { toast.error("Couldn't save your change. Please try again."); qc.invalidateQueries({ queryKey: key }); };

  const add = useMutation({
    mutationFn: async (t: Omit<Task, "id" | "done">) => {
      const { data, error } = await supabase.from("tasks").insert(t).select("id,title,deadline,priority,duration,done").single();
      if (error) throw error;
      return toTask(data);
    },
    onSuccess: (t) => setLocal((list) => [...list, t]),
    onError,
  });
  const update = useMutation({
    mutationFn: async ({ id, patch }: { id: string; patch: Partial<Omit<Task, "id">> }) => {
      const { error } = await supabase.from("tasks").update(patch).eq("id", id);
      if (error) throw error;
    },
    onMutate: ({ id, patch }) => setLocal((list) => list.map((t) => (t.id === id ? { ...t, ...patch } : t))),
    onError,
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("tasks").delete().eq("id", id);
      if (error) throw error;
    },
    onMutate: (id) => setLocal((list) => list.filter((t) => t.id !== id)),
    onError,
  });

  return { tasks: query.data ?? [], loading: query.isLoading && !!userId, add, update, remove };
}
