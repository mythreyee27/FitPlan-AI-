import { createFileRoute } from "@tanstack/react-router";
import { useProfile } from "@/hooks/use-profile";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useQueryClient } from "@tanstack/react-query";
import { calcBMI, bmiCategory, calcDailyCalories } from "@/lib/health";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Profile — FitPlan AI" }] }),
  component: ProfilePage,
});

function ProfilePage() {
  const { data } = useProfile();
  const qc = useQueryClient();
  const [f, setF] = useState<any>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (data) setF(data); }, [data]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const payload = {
      id: u.user.id,
      name: f.name,
      age: f.age ? Number(f.age) : null,
      gender: f.gender || null,
      height_cm: f.height_cm ? Number(f.height_cm) : null,
      weight_kg: f.weight_kg ? Number(f.weight_kg) : null,
      activity_level: f.activity_level || null,
      fitness_goal: f.fitness_goal || null,
    };
    const { error } = await supabase.from("profiles").upsert(payload);
    setSaving(false);
    if (error) return toast.error(error.message);
    toast.success("Profile saved");
    qc.invalidateQueries({ queryKey: ["profile"] });
  }

  const bmi = calcBMI(Number(f.weight_kg), Number(f.height_cm));
  const cals = calcDailyCalories({ ...f, age: Number(f.age), weight_kg: Number(f.weight_kg), height_cm: Number(f.height_cm) });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Profile</h1>
        <p className="text-muted-foreground">Used to compute BMI, calorie target, and AI plans.</p>
      </div>
      <div className="grid gap-6 md:grid-cols-3">
        <Card className="p-5 md:col-span-2">
          <form onSubmit={save} className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2"><Label>Name</Label><Input value={f.name ?? ""} onChange={(e) => setF({ ...f, name: e.target.value })} /></div>
            <div><Label>Age</Label><Input type="number" value={f.age ?? ""} onChange={(e) => setF({ ...f, age: e.target.value })} /></div>
            <div><Label>Gender</Label>
              <Select value={f.gender ?? ""} onValueChange={(v) => setF({ ...f, gender: v })}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="male">Male</SelectItem>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Height (cm)</Label><Input type="number" value={f.height_cm ?? ""} onChange={(e) => setF({ ...f, height_cm: e.target.value })} /></div>
            <div><Label>Weight (kg)</Label><Input type="number" value={f.weight_kg ?? ""} onChange={(e) => setF({ ...f, weight_kg: e.target.value })} /></div>
            <div><Label>Activity Level</Label>
              <Select value={f.activity_level ?? ""} onValueChange={(v) => setF({ ...f, activity_level: v })}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="sedentary">Sedentary</SelectItem>
                  <SelectItem value="light">Lightly active</SelectItem>
                  <SelectItem value="moderate">Moderately active</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="very_active">Very active</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div><Label>Fitness Goal</Label>
              <Select value={f.fitness_goal ?? ""} onValueChange={(v) => setF({ ...f, fitness_goal: v })}>
                <SelectTrigger><SelectValue placeholder="Select" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="lose">Weight Loss</SelectItem>
                  <SelectItem value="gain">Weight Gain</SelectItem>
                  <SelectItem value="maintain">Maintain Weight</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="sm:col-span-2"><Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save profile"}</Button></div>
          </form>
        </Card>
        <Card className="p-5">
          <div className="text-xs uppercase tracking-wide text-muted-foreground">Live preview</div>
          <div className="mt-4 space-y-3">
            <div><div className="text-sm text-muted-foreground">BMI</div><div className="font-display text-2xl font-bold">{bmi ?? "—"}</div><div className="text-sm text-primary">{bmiCategory(bmi)}</div></div>
            <div><div className="text-sm text-muted-foreground">Daily calorie target</div><div className="font-display text-2xl font-bold">{cals ?? "—"} <span className="text-sm font-normal text-muted-foreground">kcal</span></div></div>
          </div>
        </Card>
      </div>
    </div>
  );
}
