import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Activity, Brain, LineChart, Salad, Dumbbell, FileText } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "FitPlan AI — Smart Diet & Fitness Planner" },
      { name: "description", content: "AI-powered nutrition, workouts, BMI, calorie tracking and progress charts." },
    ],
  }),
  component: Landing,
});

function Feature({ icon: Icon, title, desc }: { icon: any; title: string; desc: string }) {
  return (
    <div className="rounded-2xl border bg-card p-6 shadow-[var(--shadow-soft)]">
      <div className="mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
        <Icon className="h-5 w-5" />
      </div>
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{desc}</p>
    </div>
  );
}

function Landing() {
  return (
    <div className="min-h-screen bg-background">
      <header className="border-b">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2 font-display text-xl font-bold">
            <span className="inline-block h-7 w-7 rounded-lg" style={{ background: "var(--gradient-hero)" }} />
            FitPlan<span className="text-primary">AI</span>
          </div>
          <Link to="/auth"><Button variant="outline">Sign in</Button></Link>
        </div>
      </header>

      <section className="mx-auto max-w-6xl px-6 py-20 text-center">
        <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border bg-card px-4 py-1.5 text-xs text-muted-foreground">
          <span className="h-1.5 w-1.5 rounded-full bg-primary" /> Powered by Gemini AI
        </div>
        <h1 className="mx-auto max-w-3xl text-5xl font-bold leading-tight md:text-6xl">
          Your personal <span className="text-primary">diet & fitness</span> coach, powered by AI.
        </h1>
        <p className="mx-auto mt-5 max-w-xl text-lg text-muted-foreground">
          Get tailored meal plans, smart workouts, BMI insights, and beautiful progress charts — all in one calm dashboard.
        </p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/auth"><Button size="lg" className="rounded-full px-7">Get started free</Button></Link>
          <a href="#features"><Button size="lg" variant="ghost" className="rounded-full">Learn more</Button></a>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-6xl px-6 pb-24">
        <div className="grid gap-5 md:grid-cols-3">
          <Feature icon={Brain} title="AI Diet Plans" desc="Personalized meals based on your goals, calories, and lifestyle." />
          <Feature icon={Dumbbell} title="Smart Workouts" desc="Home or gym routines for beginner to advanced levels." />
          <Feature icon={Activity} title="BMI & Calories" desc="Auto-calculated using Mifflin-St Jeor with activity multipliers." />
          <Feature icon={LineChart} title="Progress Tracker" desc="Log weight daily and watch your trends with live charts." />
          <Feature icon={Salad} title="Daily Tips" desc="Short, actionable nudges from your AI coach every day." />
          <Feature icon={FileText} title="PDF Reports" desc="Export your full health snapshot to share with your trainer." />
        </div>
      </section>

      <footer className="border-t py-8 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} FitPlan AI. Built with care.
      </footer>
    </div>
  );
}
