import { createFileRoute } from "@tanstack/react-router";
import { useProfile } from "@/hooks/use-profile";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { generateWorkoutPlan } from "@/lib/ai.functions";
import { useState } from "react";
import { toast } from "sonner";
import { Sparkles, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/workout")({
  head: () => ({ meta: [{ title: "Workouts — FitPlan AI" }] }),
  component: WorkoutPage,
});

function WorkoutPage() {
  const { data: profile } = useProfile();
  const qc = useQueryClient();
  const fn = useServerFn(generateWorkoutPlan);
  const [loading, setLoading] = useState(false);
  const [level, setLevel] = useState<"beginner" | "intermediate" | "advanced">("beginner");
  const [location, setLocation] = useState<"home" | "gym">("home");

  const { data: plans } = useQuery({
    queryKey: ["workout-plans"],
    queryFn: async () => (await supabase.from("workout_plans").select("*").order("created_at", { ascending: false })).data ?? [],
  });

  async function generate() {
    if (!profile?.age) return toast.error("Complete your profile first");
    setLoading(true);
    try {
      const result = await fn({ data: { ...profile, level, location } });
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("workout_plans").insert({
        user_id: u.user!.id,
        title: `${level[0].toUpperCase()+level.slice(1)} ${location} plan — ${new Date().toLocaleDateString()}`,
        goal: profile.fitness_goal,
        level, location,
        plan: result.plan,
      });
      if (error) throw error;
      toast.success("Workout plan generated");
      qc.invalidateQueries({ queryKey: ["workout-plans"] });
      qc.invalidateQueries({ queryKey: ["latest-workout"] });
    } catch (e: any) { toast.error(e.message || "Failed"); }
    finally { setLoading(false); }
  }

  async function remove(id: string) {
    await supabase.from("workout_plans").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["workout-plans"] });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Workout Planner</h1>
        <p className="text-muted-foreground">Pick your level and location — AI builds the rest.</p>
      </div>
      <Card className="p-5">
        <div className="grid items-end gap-4 sm:grid-cols-3">
          <div>
            <Label>Level</Label>
            <Select value={level} onValueChange={(v: any) => setLevel(v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="beginner">Beginner</SelectItem>
                <SelectItem value="intermediate">Intermediate</SelectItem>
                <SelectItem value="advanced">Advanced</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>Location</Label>
            <Select value={location} onValueChange={(v: any) => setLocation(v)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="home">Home</SelectItem>
                <SelectItem value="gym">Gym</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Button onClick={generate} disabled={loading}><Sparkles className="mr-2 h-4 w-4" />{loading ? "Generating..." : "Generate plan"}</Button>
        </div>
      </Card>

      <div className="grid gap-4">
        {plans?.map((p) => (
          <Card key={p.id} className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-display text-lg font-semibold">{p.title}</div>
                <div className="text-xs text-muted-foreground">{p.level} • {p.location} • {p.goal}</div>
              </div>
              <Button onClick={() => remove(p.id)} size="icon" variant="ghost"><Trash2 className="h-4 w-4" /></Button>
            </div>
            <pre className="mt-3 whitespace-pre-wrap rounded-lg bg-muted/50 p-3 text-sm">{p.plan}</pre>
          </Card>
        ))}
        {plans?.length === 0 && <Card className="p-8 text-center text-muted-foreground">No workouts yet — generate one above.</Card>}
      </div>
    </div>
  );
}
