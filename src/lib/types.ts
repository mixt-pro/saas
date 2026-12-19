export type Category = "Study" | "Work" | "Exercise" | "Personal" | "Other";

export type Repeat = "none" | "weekly";

export interface Activity {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD (anchor date)
  day: string; // Monday..Sunday (canonical key)
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  category: Category;
  repeat: Repeat;
}

export const CATEGORIES: Category[] = ["Study", "Work", "Exercise", "Personal", "Other"];

export const CATEGORY_LABELS: Record<Category, string> = {
  Study: "Étude",
  Work: "Travail",
  Exercise: "Sport",
  Personal: "Personnel",
  Other: "Autre",
};

export const CATEGORY_COLORS: Record<Category, string> = {
  Study: "bg-indigo-100 text-indigo-700 border-indigo-200",
  Work: "bg-purple-100 text-purple-700 border-purple-200",
  Exercise: "bg-emerald-100 text-emerald-700 border-emerald-200",
  Personal: "bg-amber-100 text-amber-700 border-amber-200",
  Other: "bg-gray-100 text-gray-700 border-gray-200",
};

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

export const DAY_LABELS: Record<string, string> = {
  Monday: "Lundi",
  Tuesday: "Mardi",
  Wednesday: "Mercredi",
  Thursday: "Jeudi",
  Friday: "Vendredi",
  Saturday: "Samedi",
  Sunday: "Dimanche",
};

export function dayLabel(day: string): string {
  return DAY_LABELS[day] ?? day;
}

export const HOURS = Array.from({ length: 18 }, (_, i) => i + 6); // 6..23
