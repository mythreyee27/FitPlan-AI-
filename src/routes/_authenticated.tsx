import { createFileRoute, Outlet, useNavigate, Link, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { LayoutDashboard, User, Salad, Dumbbell, LineChart, LogOut } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export const Route = createFileRoute("/_authenticated")({
  component: AuthLayout,
});

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/profile", label: "Profile", icon: User },
  { to: "/diet", label: "Diet Plan", icon: Salad },
  { to: "/workout", label: "Workouts", icon: Dumbbell },
  { to: "/progress", label: "Progress", icon: LineChart },
] as const;

function AuthLayout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
      if (!session) navigate({ to: "/auth" });
      else setEmail(session.user.email ?? null);
    });
    supabase.auth.getSession().then(({ data }) => {
      if (!data.session) navigate({ to: "/auth" });
      else { setEmail(data.session.user.email ?? null); setReady(true); }
    });
    return () => sub.subscription.unsubscribe();
  }, [navigate]);

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  if (!ready) return <div className="flex min-h-screen items-center justify-center text-muted-foreground">Loading…</div>;

  return (
    <div className="min-h-screen bg-background">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r bg-card md:flex">
        <Link to="/dashboard" className="flex items-center gap-2 px-6 py-5 font-display text-xl font-bold">
          <span className="inline-block h-7 w-7 rounded-lg" style={{ background: "var(--gradient-hero)" }} />
          FitPlan<span className="text-primary">AI</span>
        </Link>
        <nav className="flex-1 space-y-1 px-3">
          {NAV.map((n) => {
            const active = pathname === n.to;
            return (
              <Link key={n.to} to={n.to} className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${active ? "bg-primary/10 text-primary font-medium" : "text-muted-foreground hover:bg-muted hover:text-foreground"}`}>
                <n.icon className="h-4 w-4" /> {n.label}
              </Link>
            );
          })}
        </nav>
        <div className="border-t p-4">
          <div className="mb-2 truncate text-xs text-muted-foreground">{email}</div>
          <Button onClick={signOut} variant="outline" size="sm" className="w-full"><LogOut className="mr-2 h-4 w-4" />Sign out</Button>
        </div>
      </aside>
      <header className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b bg-card px-4 py-3 md:hidden">
        <div className="font-display text-lg font-bold">FitPlan<span className="text-primary">AI</span></div>
        <Button onClick={signOut} variant="outline" size="sm"><LogOut className="h-4 w-4" /></Button>
      </header>
      <nav className="flex gap-1 overflow-x-auto border-b bg-card px-3 py-2 md:hidden">
        {NAV.map((n) => {
          const active = pathname === n.to;
          return (
            <Link key={n.to} to={n.to} className={`whitespace-nowrap rounded-lg px-3 py-1.5 text-sm ${active ? "bg-primary/10 text-primary" : "text-muted-foreground"}`}>
              {n.label}
            </Link>
          );
        })}
      </nav>
      <main className="md:pl-60"><div className="mx-auto max-w-6xl p-6">
        <Outlet />
      </div></main>
    </div>
  );
}
