import { createFileRoute } from "@tanstack/react-router";
import { useProfile } from "@/hooks/use-profile";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import { generateDietPlan } from "@/lib/ai.functions";
import { calcDailyCalories } from "@/lib/health";
import { useState } from "react";
import { toast } from "sonner";
import { Sparkles, Trash2 } from "lucide-react";

export const Route = createFileRoute("/_authenticated/diet")({
  head: () => ({ meta: [{ title: "Diet Plan — FitPlan AI" }] }),
  component: DietPage,
});

function DietPage() {
  const { data: profile } = useProfile();
  const qc = useQueryClient();
  const fn = useServerFn(generateDietPlan);
  const [loading, setLoading] = useState(false);

  const { data: plans } = useQuery({
    queryKey: ["diet-plans"],
    queryFn: async () => (await supabase.from("diet_plans").select("*").order("created_at", { ascending: false })).data ?? [],
  });

  async function generate() {
    if (!profile?.age) return toast.error("Complete your profile first");
    setLoading(true);
    try {
      const calories = calcDailyCalories(profile) ?? undefined;
      const result = await fn({ data: { ...profile, calories } });
      const { data: u } = await supabase.auth.getUser();
      const { error } = await supabase.from("diet_plans").insert({
        user_id: u.user!.id,
        title: `Plan — ${new Date().toLocaleDateString()}`,
        goal: profile.fitness_goal,
        calories,
        breakfast: result.breakfast ?? "",
        lunch: result.lunch ?? "",
        dinner: result.dinner ?? "",
        snacks: result.snacks ?? "",
        notes: result.notes ?? "",
      });
      if (error) throw error;
      toast.success("Diet plan generated");
      qc.invalidateQueries({ queryKey: ["diet-plans"] });
      qc.invalidateQueries({ queryKey: ["latest-diet"] });
    } catch (e: any) {
      toast.error(e.message || "Failed to generate");
    } finally { setLoading(false); }
  }

  async function remove(id: string) {
    await supabase.from("diet_plans").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["diet-plans"] });
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-3xl font-bold">Diet Planner</h1>
          <p className="text-muted-foreground">AI-generated meals tailored to your goal.</p>
        </div>
        <Button onClick={generate} disabled={loading}><Sparkles className="mr-2 h-4 w-4" />{loading ? "Generating..." : "Generate plan"}</Button>
      </div>

      {plans?.length === 0 && <Card className="p-8 text-center text-muted-foreground">No plans yet — click "Generate plan" to create your first.</Card>}

      <div className="grid gap-4">
        {plans?.map((p) => (
          <Card key={p.id} className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <div className="font-display text-lg font-semibold">{p.title}</div>
                <div className="text-xs text-muted-foreground">{p.calories} kcal • {p.goal}</div>
              </div>
              <Button onClick={() => remove(p.id)} size="icon" variant="ghost"><Trash2 className="h-4 w-4" /></Button>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {[["Breakfast", p.breakfast], ["Lunch", p.lunch], ["Dinner", p.dinner], ["Snacks", p.snacks]].map(([k, v]) => (
                <div key={k as string} className="rounded-lg bg-muted/50 p-3">
                  <div className="text-xs font-semibold uppercase tracking-wide text-primary">{k}</div>
                  <pre className="mt-1 whitespace-pre-wrap text-sm">{v as string}</pre>
                </div>
              ))}
            </div>
            {p.notes && <p className="mt-3 text-sm text-muted-foreground">{p.notes}</p>}
          </Card>
        ))}
      </div>
    </div>
  );
}
