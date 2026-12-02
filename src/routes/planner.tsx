import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CalendarCheck, Loader2, Plus, Sparkles, Trash2, Lightbulb } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CopyButton, Disclaimer, PageHeader } from "@/components/ai-bits";
import { useLocalStorage } from "@/lib/use-local-storage";
import { planSchedule } from "@/lib/ai.functions";
import { useUser } from "@/lib/use-session";
import { useTasks } from "@/lib/use-tasks";
import type { Priority, Schedule, Slot, Task } from "@/lib/planner-types";

export const Route = createFileRoute("/planner")({
  head: () => ({ meta: [{ title: "AI Task Planner · AI Workplace Productivity Assistant" }, { name: "description", content: "Prioritise tasks and generate daily or weekly schedules with suggested time slots." }, { property: "og:title", content: "AI Task Planner · AI Workplace Productivity Assistant" }, { property: "og:description", content: "Prioritise tasks and generate daily or weekly schedules with suggested time slots." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: PlannerPage,
});

const prioStyle: Record<Slot["priority"], string> = {
  High: "bg-destructive/10 text-destructive border-destructive/30",
  Medium: "bg-warning/15 text-foreground border-warning/40",
  Low: "bg-secondary text-secondary-foreground border-border",
  Break: "bg-muted text-muted-foreground border-border",
};

function scheduleToText(s: Schedule) {
  return s.days.map((d) => `${d.day}\n` + d.slots.map((x) => `  ${x.start}-${x.end}  ${x.task}${x.note ? ` — ${x.note}` : ""}`).join("\n")).join("\n\n");
}

function PlannerPage() {
  const plan = useServerFn(planSchedule);
  const { user, ready } = useUser();
  const { tasks, loading: tasksLoading, add, update, remove } = useTasks(user?.id ?? null);
  const [prefs, setPrefs] = useLocalStorage("wa.plannerPrefs", { mode: "daily" as "daily" | "weekly", workStart: "09:00", workEnd: "17:00" });
  const [schedule, setSchedule] = useLocalStorage<Schedule | null>("wa.schedule", null);
  const [draft, setDraft] = useState({ title: "", deadline: "", priority: "Medium" as Priority, duration: 60 });
  const [loading, setLoading] = useState(false);

  function addTask(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.title.trim()) { toast.error("Give the task a name."); return; }
    if (!user) { toast.error("Sign in to save tasks."); return; }
    add.mutate({ ...draft, title: draft.title.trim() });
    setDraft({ ...draft, title: "", deadline: "" });
  }
  const updateTask = (id: string, patch: Partial<Omit<Task, "id">>) => update.mutate({ id, patch });

  async function generate() {
    const open = tasks.filter((t) => !t.done);
    if (!open.length) { toast.error("Add at least one open task first."); return; }
    setLoading(true);
    try {
      const today = new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
      const res = await plan({ data: { tasks: open.map(({ title, deadline, priority, duration }) => ({ title, deadline: deadline || "none", priority, duration })), mode: prefs.mode, today, workStart: prefs.workStart, workEnd: prefs.workEnd } });
      if (res.error || !res.schedule) toast.error(res.error ?? "No schedule returned.");
      else { setSchedule(res.schedule); toast.success("Schedule ready"); }
    } catch {
      toast.error("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const editSlot = (di: number, si: number, patch: Partial<Slot>) => schedule && setSchedule({ ...schedule, days: schedule.days.map((d, i) => i !== di ? d : { ...d, slots: d.slots.map((s, j) => (j === si ? { ...s, ...patch } : s)) }) });
  const removeSlot = (di: number, si: number) => schedule && setSchedule({ ...schedule, days: schedule.days.map((d, i) => i !== di ? d : { ...d, slots: d.slots.filter((_, j) => j !== si) }) });
  const addSlot = (di: number) => schedule && setSchedule({ ...schedule, days: schedule.days.map((d, i) => i !== di ? d : { ...d, slots: [...d.slots, { start: "", end: "", task: "New block", priority: "Medium", note: "" }] }) });

  return (
    <div>
      <PageHeader title="AI Task Planner" description="Add your tasks, then let AI prioritise them and suggest time slots." />
      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <div className="space-y-6">
          <Card className="gap-4 p-5 shadow-card">
            <h2 className="font-semibold">Add a task</h2>
            <form onSubmit={addTask} className="space-y-3">
              <div className="space-y-2">
                <Label htmlFor="t-title">Task</Label>
                <Input id="t-title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} placeholder="e.g. Prepare client presentation" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-2">
                  <Label htmlFor="t-dl">Deadline</Label>
                  <Input id="t-dl" type="date" value={draft.deadline} onChange={(e) => setDraft({ ...draft, deadline: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>Priority</Label>
                  <Select value={draft.priority} onValueChange={(v) => setDraft({ ...draft, priority: v as Priority })}>
                    <SelectTrigger aria-label="Priority"><SelectValue /></SelectTrigger>
                    <SelectContent>{(["High", "Medium", "Low"] as const).map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="t-dur">Minutes</Label>
                  <Input id="t-dur" type="number" min={5} max={1440} step={5} value={draft.duration} onChange={(e) => setDraft({ ...draft, duration: Math.max(5, Math.min(1440, Number(e.target.value) || 5)) })} />
                </div>
              </div>
              <Button type="submit" variant="secondary" className="w-full" disabled={add.isPending}>{add.isPending ? <Loader2 className="animate-spin" /> : <Plus />} Add task</Button>
            </form>
          </Card>

          <Card className="gap-3 p-5 shadow-card">
            <h2 className="font-semibold">Your tasks <span className="text-sm font-normal text-muted-foreground">({tasks.length})</span></h2>
            {ready && !user && <p className="text-sm text-muted-foreground"><Link to="/auth" className="font-semibold text-primary">Sign in</Link> to save your tasks to your account.</p>}
            {user && tasksLoading && <Skeleton className="h-12 w-full" />}
            {user && !tasksLoading && tasks.length === 0 && <p className="text-sm text-muted-foreground">No tasks yet. Add your first one above.</p>}
            <ul className="space-y-2">
              {tasks.map((t) => (
                <li key={t.id} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-lg border p-2">
                  <Checkbox checked={t.done} onCheckedChange={(v) => updateTask(t.id, { done: v === true })} aria-label={`Mark ${t.title} done`} />
                  <div className="min-w-0">
                    <Input defaultValue={t.title} onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== t.title) updateTask(t.id, { title: v }); }} aria-label="Task name" className={`h-8 border-transparent px-1 shadow-none focus-visible:border-input ${t.done ? "text-muted-foreground line-through" : ""}`} />
                    <div className="mt-1 flex flex-wrap items-center gap-1.5 px-1 text-xs text-muted-foreground">
                      <button type="button" onClick={() => updateTask(t.id, { priority: t.priority === "High" ? "Medium" : t.priority === "Medium" ? "Low" : "High" })} className={`rounded-full border px-2 py-0.5 font-medium ${prioStyle[t.priority]}`} title="Click to change priority">{t.priority}</button>
                      <span>{t.duration} min</span>
                      {t.deadline && <span>· due {new Date(t.deadline + "T00:00").toLocaleDateString(undefined, { day: "numeric", month: "short" })}</span>}
                    </div>
                  </div>
                  <Button variant="ghost" size="icon" aria-label={`Delete ${t.title}`} onClick={() => remove.mutate(t.id)}><Trash2 /></Button>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        <Card className="gap-4 p-5 shadow-card">
          <div className="grid gap-3 sm:grid-cols-2 sm:items-end xl:grid-cols-[auto_minmax(0,1fr)_auto]">
            <div className="space-y-2">
              <Label>Plan for</Label>
              <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
                {(["daily", "weekly"] as const).map((m) => (
                  <button key={m} type="button" onClick={() => setPrefs({ ...prefs, mode: m })} className={`rounded-md px-3 py-1.5 text-sm font-medium capitalize ${prefs.mode === m ? "bg-card text-primary shadow-sm" : "text-muted-foreground"}`}>{m === "daily" ? "Today" : "This week"}</button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-2"><Label htmlFor="ws">Start</Label><Input id="ws" type="time" value={prefs.workStart} onChange={(e) => setPrefs({ ...prefs, workStart: e.target.value })} /></div>
              <div className="space-y-2"><Label htmlFor="we">End</Label><Input id="we" type="time" value={prefs.workEnd} onChange={(e) => setPrefs({ ...prefs, workEnd: e.target.value })} /></div>
            </div>
            <Button onClick={generate} disabled={loading} className="bg-gradient-primary sm:col-span-2 xl:col-span-1">
              {loading ? <Loader2 className="animate-spin" /> : <Sparkles />} {loading ? "Planning…" : "Generate schedule"}
            </Button>
          </div>

          {loading ? (
            <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
          ) : !schedule ? (
            <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed py-12 text-center text-sm text-muted-foreground">
              <CalendarCheck className="size-8 text-primary-glow" />
              Your schedule will appear here. Every block is editable.
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold">Suggested schedule</h2>
                <div className="flex gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setSchedule(null)}>Clear</Button>
                  <CopyButton text={scheduleToText(schedule)} />
                </div>
              </div>
              {schedule.days.map((d, di) => (
                <div key={di} className="space-y-2">
                  <Input value={d.day} aria-label="Day" onChange={(e) => setSchedule({ ...schedule, days: schedule.days.map((x, i) => (i === di ? { ...x, day: e.target.value } : x)) })} className="h-8 border-transparent px-1 text-sm font-bold text-primary shadow-none focus-visible:border-input" />
                  {d.slots.map((s, si) => (
                    <div key={si} className={`grid grid-cols-[minmax(0,1fr)_auto] gap-2 rounded-lg border-l-4 border p-2 ${s.priority === "Break" ? "bg-muted/50" : "bg-card"}`}>
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-1">
                          <Input value={s.start} onChange={(e) => editSlot(di, si, { start: e.target.value })} aria-label="Start time" className="h-7 w-16 px-1 text-xs" />
                          <span className="text-xs text-muted-foreground">–</span>
                          <Input value={s.end} onChange={(e) => editSlot(di, si, { end: e.target.value })} aria-label="End time" className="h-7 w-16 px-1 text-xs" />
                          <span className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${prioStyle[s.priority]}`}>{s.priority}</span>
                        </div>
                        <Input value={s.task} onChange={(e) => editSlot(di, si, { task: e.target.value })} aria-label="Block task" className="h-8 border-transparent px-1 font-medium shadow-none focus-visible:border-input" />
                        {s.priority !== "Break" && <Input value={s.note} onChange={(e) => editSlot(di, si, { note: e.target.value })} aria-label="Note" placeholder="Note" className="h-7 border-transparent px-1 text-xs text-muted-foreground shadow-none focus-visible:border-input" />}
                      </div>
                      <Button variant="ghost" size="icon" aria-label="Remove block" onClick={() => removeSlot(di, si)}><Trash2 /></Button>
                    </div>
                  ))}
                  <Button variant="ghost" size="sm" onClick={() => addSlot(di)}><Plus /> Add block</Button>
                </div>
              ))}
              {schedule.tips.length > 0 && (
                <div className="rounded-lg bg-secondary p-3 text-sm">
                  <p className="mb-1 flex items-center gap-1 font-semibold text-secondary-foreground"><Lightbulb className="size-4" /> Planning tips</p>
                  <ul className="list-disc space-y-1 pl-5 text-secondary-foreground/90">{schedule.tips.map((t, i) => <li key={i}>{t}</li>)}</ul>
                </div>
              )}
            </div>
          )}
          <Disclaimer />
        </Card>
      </div>
    </div>
  );
}
