import { createServerFn } from "@tanstack/react-start";
import { generateText } from "ai";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { createLovableAiGatewayProvider } from "./ai-gateway.server";

const MODEL = "google/gemini-3-flash-preview";

function getModel() {
  const key = process.env.LOVABLE_API_KEY;
  if (!key) throw new Error("Missing LOVABLE_API_KEY");
  return createLovableAiGatewayProvider(key)(MODEL);
}

const profileShape = z.object({
  name: z.string().optional(),
  age: z.number().optional(),
  gender: z.string().optional(),
  height_cm: z.number().optional(),
  weight_kg: z.number().optional(),
  activity_level: z.string().optional(),
  fitness_goal: z.string().optional(),
  calories: z.number().optional(),
});

/** Generate a diet plan via Gemini. */
export const generateDietPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => profileShape.parse(input))
  .handler(async ({ data }) => {
    const prompt = `You are a certified nutritionist. Create a one-day diet plan for this user.
Profile: ${JSON.stringify(data)}
Daily calorie target: ${data.calories ?? "estimate from profile"}
Return STRICT JSON ONLY with keys: breakfast, lunch, dinner, snacks, notes. Each meal value is a short multi-line string listing foods and approx kcal. No markdown, no code fences.`;
    const { text } = await generateText({ model: getModel(), prompt });
    return parseJsonLoose(text);
  });

/** Generate a workout plan via Gemini. */
export const generateWorkoutPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) =>
    profileShape.extend({
      level: z.enum(["beginner", "intermediate", "advanced"]),
      location: z.enum(["home", "gym"]),
    }).parse(input),
  )
  .handler(async ({ data }) => {
    const prompt = `You are a certified personal trainer. Build a 7-day workout plan.
Profile: ${JSON.stringify(data)}
Level: ${data.level}. Location: ${data.location}.
Return a clean plain-text plan with one day per line, exercises with sets x reps. No markdown headings, no code fences.`;
    const { text } = await generateText({ model: getModel(), prompt });
    return { plan: text.trim() };
  });

/** Get a short daily health tip. */
export const generateHealthTip = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => profileShape.parse(input))
  .handler(async ({ data }) => {
    const prompt = `Give ONE short, actionable health tip (max 2 sentences) personalized to: ${JSON.stringify(data)}. Plain text only.`;
    const { text } = await generateText({ model: getModel(), prompt });
    return { tip: text.trim() };
  });

function parseJsonLoose(text: string) {
  const cleaned = text.replace(/```json\s*|\s*```/g, "").trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const m = cleaned.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
    return { breakfast: "", lunch: "", dinner: "", snacks: "", notes: cleaned };
  }
}
