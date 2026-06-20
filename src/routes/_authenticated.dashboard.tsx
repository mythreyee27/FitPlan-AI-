import { createFileRoute, Link } from "@tanstack/react-router";
import { useProfile } from "@/hooks/use-profile";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { calcBMI, bmiCategory, calcDailyCalories, GOAL_LABEL } from "@/lib/health";
import { useServerFn } from "@tanstack/react-start";
import { generateHealthTip } from "@/lib/ai.functions";
import { useEffect, useState } from "react";
import { jsPDF } from "jspdf";
import { Download, Sparkles } from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — FitPlan AI" }] }),
  component: Dashboard,
});

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <Card className="p-5">
      <div className="text-xs uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-2 font-display text-3xl font-bold">{value}</div>
      {sub && <div className="mt-1 text-sm text-muted-foreground">{sub}</div>}
    </Card>
  );
}

function Dashboard() {
  const { data: profile } = useProfile();
  const tipFn = useServerFn(generateHealthTip);
  const [tip, setTip] = useState<string>("");

  const { data: latestDiet } = useQuery({
    queryKey: ["latest-diet"],
    queryFn: async () => (await supabase.from("diet_plans").select("*").order("created_at", { ascending: false }).limit(1)).data?.[0],
  });
  const { data: latestWorkout } = useQuery({
    queryKey: ["latest-workout"],
    queryFn: async () => (await supabase.from("workout_plans").select("*").order("created_at", { ascending: false }).limit(1)).data?.[0],
  });
  const { data: progress } = useQuery({
    queryKey: ["progress"],
    queryFn: async () => (await supabase.from("progress_records").select("*").order("recorded_on", { ascending: true })).data ?? [],
  });

  const bmi = calcBMI(profile?.weight_kg, profile?.height_cm);
  const cals = calcDailyCalories(profile ?? {});

  useEffect(() => {
    if (!profile) return;
    tipFn({ data: { ...profile, calories: cals ?? undefined } }).then((r) => setTip(r.tip)).catch(() => {});
  }, [profile, cals, tipFn]);

  function exportPdf() {
    const doc = new jsPDF();
    let y = 15;
    doc.setFont("helvetica", "bold"); doc.setFontSize(18);
    doc.text("FitPlan AI — Health Report", 14, y); y += 10;
    doc.setFont("helvetica", "normal"); doc.setFontSize(11);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 14, y); y += 10;
    const lines = [
      `Name: ${profile?.name ?? "—"}`,
      `Email: ${profile?.email ?? "—"}`,
      `Age: ${profile?.age ?? "—"}   Gender: ${profile?.gender ?? "—"}`,
      `Height: ${profile?.height_cm ?? "—"} cm   Weight: ${profile?.weight_kg ?? "—"} kg`,
      `Activity: ${profile?.activity_level ?? "—"}   Goal: ${GOAL_LABEL[profile?.fitness_goal ?? ""] ?? "—"}`,
      `BMI: ${bmi ?? "—"} (${bmiCategory(bmi)})`,
      `Daily calorie target: ${cals ?? "—"} kcal`,
    ];
    lines.forEach((l) => { doc.text(l, 14, y); y += 7; });
    y += 4;
    doc.setFont("helvetica", "bold"); doc.text("Latest Diet Plan", 14, y); y += 6;
    doc.setFont("helvetica", "normal");
    const d = latestDiet;
    const dietText = d ? `${d.title}\nBreakfast: ${d.breakfast}\nLunch: ${d.lunch}\nDinner: ${d.dinner}\nSnacks: ${d.snacks}` : "No plan yet.";
    doc.text(doc.splitTextToSize(dietText, 180), 14, y); y += 50;
    doc.setFont("helvetica", "bold"); doc.text("Latest Workout Plan", 14, y); y += 6;
    doc.setFont("helvetica", "normal");
    doc.text(doc.splitTextToSize(latestWorkout?.plan ?? "No plan yet.", 180), 14, y); y += 50;
    doc.setFont("helvetica", "bold"); doc.text("Progress Summary", 14, y); y += 6;
    doc.setFont("helvetica", "normal");
    const ps = progress?.length ? `${progress.length} entries. Start ${progress[0].weight_kg} kg → Latest ${progress[progress.length-1].weight_kg} kg.` : "No progress entries yet.";
    doc.text(ps, 14, y);
    doc.save("fitplan-report.pdf");
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold">Welcome back{profile?.name ? `, ${profile.name}` : ""}</h1>
          <p className="text-muted-foreground">Here's your snapshot.</p>
        </div>
        <Button onClick={exportPdf} variant="outline"><Download className="mr-2 h-4 w-4" />Export PDF</Button>
      </div>

      {!profile?.age && (
        <Card className="border-primary/30 bg-primary/5 p-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <div className="font-semibold">Complete your profile</div>
              <p className="text-sm text-muted-foreground">Add your stats to unlock BMI, calorie targets, and personalized AI plans.</p>
            </div>
            <Link to="/profile"><Button>Set up</Button></Link>
          </div>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <Stat label="BMI" value={bmi?.toString() ?? "—"} sub={bmiCategory(bmi)} />
        <Stat label="Daily Calories" value={cals ? `${cals}` : "—"} sub="kcal target" />
        <Stat label="Goal" value={GOAL_LABEL[profile?.fitness_goal ?? ""] ?? "—"} sub={profile?.activity_level ?? ""} />
      </div>

      {tip && (
        <Card className="p-5">
          <div className="mb-2 flex items-center gap-2 text-xs uppercase tracking-wide text-primary"><Sparkles className="h-4 w-4" /> AI tip of the day</div>
          <p className="text-base">{tip}</p>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        <Card className="p-5">
          <div className="mb-2 flex items-center justify-between"><div className="font-semibold">Latest diet plan</div><Link to="/diet" className="text-sm text-primary">Open →</Link></div>
          {latestDiet ? (
            <div className="space-y-1 text-sm text-muted-foreground">
              <div><b className="text-foreground">Breakfast:</b> {latestDiet.breakfast?.slice(0, 80)}…</div>
              <div><b className="text-foreground">Lunch:</b> {latestDiet.lunch?.slice(0, 80)}…</div>
              <div><b className="text-foreground">Dinner:</b> {latestDiet.dinner?.slice(0, 80)}…</div>
            </div>
          ) : <p className="text-sm text-muted-foreground">No plan yet — generate one.</p>}
        </Card>
        <Card className="p-5">
          <div className="mb-2 flex items-center justify-between"><div className="font-semibold">Latest workout</div><Link to="/workout" className="text-sm text-primary">Open →</Link></div>
          {latestWorkout ? <pre className="whitespace-pre-wrap text-sm text-muted-foreground">{latestWorkout.plan?.slice(0, 280)}…</pre> : <p className="text-sm text-muted-foreground">No plan yet — generate one.</p>}
        </Card>
      </div>

      <Card className="p-5">
        <div className="mb-2 flex items-center justify-between"><div className="font-semibold">Progress overview</div><Link to="/progress" className="text-sm text-primary">Track →</Link></div>
        <p className="text-sm text-muted-foreground">{progress?.length ?? 0} entries logged.</p>
      </Card>
    </div>
  );
}
