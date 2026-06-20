import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useState } from "react";
import { toast } from "sonner";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";

export const Route = createFileRoute("/_authenticated/progress")({
  head: () => ({ meta: [{ title: "Progress — FitPlan AI" }] }),
  component: ProgressPage,
});

function ProgressPage() {
  const qc = useQueryClient();
  const [weight, setWeight] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));

  const { data: entries } = useQuery({
    queryKey: ["progress"],
    queryFn: async () => (await supabase.from("progress_records").select("*").order("recorded_on", { ascending: true })).data ?? [],
  });

  async function log(e: React.FormEvent) {
    e.preventDefault();
    if (!weight) return;
    const { data: u } = await supabase.auth.getUser();
    const { error } = await supabase.from("progress_records").upsert({
      user_id: u.user!.id, weight_kg: Number(weight), recorded_on: date,
    }, { onConflict: "user_id,recorded_on" });
    if (error) return toast.error(error.message);
    toast.success("Logged");
    setWeight("");
    qc.invalidateQueries({ queryKey: ["progress"] });
  }

  async function remove(id: string) {
    await supabase.from("progress_records").delete().eq("id", id);
    qc.invalidateQueries({ queryKey: ["progress"] });
  }

  const chartData = (entries ?? []).map((e) => ({ date: e.recorded_on, weight: Number(e.weight_kg) }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold">Progress Tracker</h1>
        <p className="text-muted-foreground">Log your weight and watch the trend.</p>
      </div>

      <Card className="p-5">
        <form onSubmit={log} className="grid items-end gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <div><Label>Date</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
          <div><Label>Weight (kg)</Label><Input type="number" step="0.1" value={weight} onChange={(e) => setWeight(e.target.value)} required /></div>
          <Button type="submit">Log entry</Button>
        </form>
      </Card>

      <Card className="p-5">
        <div className="mb-4 font-semibold">Weight trend</div>
        {chartData.length > 0 ? (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" stroke="currentColor" fontSize={12} />
                <YAxis stroke="currentColor" fontSize={12} domain={["auto", "auto"]} />
                <Tooltip contentStyle={{ background: "hsl(var(--card))", border: "1px solid hsl(var(--border))", borderRadius: 8 }} />
                <Line type="monotone" dataKey="weight" stroke="oklch(0.55 0.16 155)" strokeWidth={2.5} dot={{ r: 4 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : <p className="py-12 text-center text-muted-foreground">Log at least one entry to see your trend.</p>}
      </Card>

      <Card className="p-5">
        <div className="mb-3 font-semibold">History</div>
        <div className="divide-y">
          {entries?.slice().reverse().map((e) => (
            <div key={e.id} className="flex items-center justify-between py-2 text-sm">
              <span className="text-muted-foreground">{e.recorded_on}</span>
              <span className="font-medium">{e.weight_kg} kg</span>
              <Button onClick={() => remove(e.id)} size="sm" variant="ghost">Remove</Button>
            </div>
          ))}
          {entries?.length === 0 && <p className="py-6 text-center text-sm text-muted-foreground">No entries yet.</p>}
        </div>
      </Card>
    </div>
  );
}
