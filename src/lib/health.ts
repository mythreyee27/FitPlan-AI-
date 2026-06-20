// Shared client-safe BMI / calorie helpers.
export type Profile = {
  age?: number | null;
  gender?: string | null;
  height_cm?: number | null;
  weight_kg?: number | null;
  activity_level?: string | null;
  fitness_goal?: string | null;
};

export function calcBMI(weight_kg?: number | null, height_cm?: number | null) {
  if (!weight_kg || !height_cm) return null;
  const m = height_cm / 100;
  return +(weight_kg / (m * m)).toFixed(1);
}

export function bmiCategory(bmi: number | null) {
  if (bmi == null) return "—";
  if (bmi < 18.5) return "Underweight";
  if (bmi < 25) return "Normal Weight";
  if (bmi < 30) return "Overweight";
  return "Obese";
}

const ACTIVITY: Record<string, number> = {
  sedentary: 1.2,
  light: 1.375,
  moderate: 1.55,
  active: 1.725,
  very_active: 1.9,
};

/** Mifflin-St Jeor BMR + activity multiplier + goal adjustment. */
export function calcDailyCalories(p: Profile) {
  if (!p.weight_kg || !p.height_cm || !p.age || !p.gender) return null;
  const s = p.gender === "male" ? 5 : p.gender === "female" ? -161 : -78;
  const bmr = 10 * p.weight_kg + 6.25 * p.height_cm - 5 * p.age + s;
  const mult = ACTIVITY[p.activity_level ?? "moderate"] ?? 1.55;
  let tdee = bmr * mult;
  if (p.fitness_goal === "lose") tdee -= 400;
  if (p.fitness_goal === "gain") tdee += 400;
  return Math.round(tdee);
}

export const GOAL_LABEL: Record<string, string> = {
  lose: "Weight Loss",
  gain: "Weight Gain",
  maintain: "Maintain Weight",
};
