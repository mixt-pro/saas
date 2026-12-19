"use client";

import { useState, useEffect } from "react";
import { Activity, CATEGORIES, CATEGORY_LABELS, Category } from "@/lib/types";

export default function ActivityModal({
  open,
  initial,
  onClose,
  onSave,
  onDelete,
}: {
  open: boolean;
  initial: Activity | null;
  onClose: () => void;
  onSave: (a: Activity) => void;
  onDelete?: (id: string) => void;
}) {
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:00");
  const [category, setCategory] = useState<Category>("Study");
  const [repeat, setRepeat] = useState<"none" | "weekly">("none");

  useEffect(() => {
    if (initial) {
      // Sync the form when the edited activity changes (external prop sync).
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTitle(initial.title);
      setDate(initial.date);
      setStartTime(initial.startTime);
      setEndTime(initial.endTime);
      setCategory(initial.category);
      setRepeat(initial.repeat);
    } else {
      setTitle("");
      setDate(new Date().toISOString().slice(0, 10));
      setStartTime("09:00");
      setEndTime("10:00");
      setCategory("Study");
      setRepeat("none");
    }
  }, [initial, open]);

  if (!open) return null;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const id = initial?.id || crypto.randomUUID();
    const d = new Date(date + "T00:00:00");
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const day = days[d.getDay()];
    onSave({ id, title, date, day, startTime, endTime, category, repeat });
    onClose();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">
          {initial ? "Modifier l'activité" : "Nouvelle activité"}
        </h2>
        <form onSubmit={submit} className="flex flex-col gap-3">
          <label className="text-sm text-gray-600">
            Titre
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
              className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm text-gray-600">
              Date
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </label>
            <label className="text-sm text-gray-600">
              Catégorie
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Category)}
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {CATEGORY_LABELS[c]}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm text-gray-600">
              Début
              <input
                type="time"
                value={startTime}
                onChange={(e) => setStartTime(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </label>
            <label className="text-sm text-gray-600">
              Fin
              <input
                type="time"
                value={endTime}
                onChange={(e) => setEndTime(e.target.value)}
                required
                className="mt-1 w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
              />
            </label>
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-600">
            <input
              type="checkbox"
              checked={repeat === "weekly"}
              onChange={(e) => setRepeat(e.target.checked ? "weekly" : "none")}
            />
            Répéter chaque semaine
          </label>
          <div className="flex items-center justify-between mt-2">
            {initial && onDelete ? (
              <button
                type="button"
                onClick={() => {
                  onDelete(initial.id);
                  onClose();
                }}
                className="text-sm text-red-600 hover:underline"
              >
                Supprimer
              </button>
            ) : (
              <span />
            )}
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg text-sm text-gray-600 hover:bg-gray-100"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-sm bg-indigo-600 text-white hover:bg-indigo-700"
              >
                Enregistrer
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
