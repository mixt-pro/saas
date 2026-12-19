"use client";

import { useEffect, useState } from "react";
import Sidebar from "@/components/Sidebar";
import WeeklyGrid from "@/components/WeeklyGrid";
import ActivityModal from "@/components/ActivityModal";
import VoicePanel from "@/components/VoicePanel";
import { Activity, CATEGORY_LABELS } from "@/lib/types";
import { loadActivities, saveActivities } from "@/lib/storage";
import { todayStr, dayName } from "@/lib/dates";

function wordsOf(value: string): string[] {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter(Boolean);
}

const TITLE_STOP_WORDS = new Set([
  "mon",
  "ma",
  "mes",
  "le",
  "la",
  "les",
  "un",
  "une",
  "des",
  "du",
  "de",
  "d",
  "seance",
  "activite",
  "rendez",
  "vous",
  "j",
  "ai",
]);

export default function Home() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [view, setView] = useState<"dashboard" | "week" | "voice">("dashboard");
  const [weekBase, setWeekBase] = useState<Date | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Activity | null>(null);
  const [mounted, setMounted] = useState(false);
  const [today, setToday] = useState<string>("");
  const [todayDayName, setTodayDayName] = useState<string>("");
  const [nowMin, setNowMin] = useState<number>(0);

  useEffect(() => {
    // Hydrate from localStorage after mount (external system sync).
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setActivities(loadActivities());
    setWeekBase(new Date());
    const t = todayStr();
    setToday(t);
    setTodayDayName(dayName(new Date(t + "T00:00:00")));
    const n = new Date();
    setNowMin(n.getHours() * 60 + n.getMinutes());
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted) saveActivities(activities);
  }, [activities, mounted]);

  function addActivity(a: Omit<Activity, "id"> & { id?: string }) {
    const act: Activity = { ...a, id: a.id || crypto.randomUUID() };
    setActivities((prev) => [...prev, act]);
  }

  function updateActivity(a: Activity) {
    setActivities((prev) => prev.map((x) => (x.id === a.id ? a : x)));
  }

  function deleteActivity(id: string) {
    setActivities((prev) => prev.filter((x) => x.id !== id));
  }

  function deleteByTitle(title: string) {
    const target = wordsOf(title);
    const words = target.filter((w) => !TITLE_STOP_WORDS.has(w));
    setActivities((prev) =>
      prev.filter((x) => {
        const t = wordsOf(x.title);
        const match = words.length
          ? words.some((w) => t.includes(w))
          : t.join(" ") === target.join(" ");
        return !match;
      })
    );
  }

  function moveByTitle(title: string, newTime: string) {
    const target = wordsOf(title);
    const words = target.filter((w) => !TITLE_STOP_WORDS.has(w) && w !== "etude");
    setActivities((prev) =>
      prev.map((x) => {
        const t = wordsOf(x.title);
        const match = words.length
          ? words.some((w) => t.includes(w))
          : t.join(" ") === target.join(" ");
        if (match) {
          const [sh, sm] = x.startTime.split(":").map(Number);
          const [eh, em] = x.endTime.split(":").map(Number);
          const dur = eh * 60 + em - (sh * 60 + sm);
          const [nh, nm] = newTime.split(":").map(Number);
          const endMin = nh * 60 + nm + (dur > 0 ? dur : 60);
          const endH = Math.floor(endMin / 60);
          const endM = endMin % 60;
          return {
            ...x,
            startTime: newTime,
            endTime: `${String(endH).padStart(2, "0")}:${String(endM).padStart(2, "0")}`,
          };
        }
        return x;
      })
    );
  }

  const todayActivities = activities
    .filter((a) => a.date === today || (a.repeat === "weekly" && a.day === todayDayName))
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  const nextActivity = todayActivities.find((a) => {
    const [h, m] = a.startTime.split(":").map(Number);
    return h * 60 + m >= nowMin;
  });

  const counts: Record<string, number> = {};
  activities.forEach((a) => {
    counts[a.category] = (counts[a.category] || 0) + 1;
  });

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar view={view} setView={setView} />
      <main className="flex-1 overflow-auto">
        <div className="p-6 max-w-7xl mx-auto">
          {view === "dashboard" && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-gray-900">Tableau de bord</h1>
                <button
                  onClick={() => {
                    setEditing(null);
                    setModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm hover:bg-indigo-700"
                >
                  + Ajouter une activité
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-2xl bg-white border border-gray-200 p-5">
                  <div className="text-xs text-gray-400 mb-1">Aujourd&apos;hui</div>
                  <div className="text-2xl font-bold text-gray-900">{todayActivities.length}</div>
                  <div className="text-xs text-gray-500">activités</div>
                </div>
                <div className="rounded-2xl bg-white border border-gray-200 p-5">
                  <div className="text-xs text-gray-400 mb-1">Prochaine</div>
                  <div className="text-lg font-semibold text-gray-900 truncate">
                    {nextActivity ? nextActivity.title : "Aucune"}
                  </div>
                  <div className="text-xs text-gray-500">
                    {nextActivity
                      ? `${nextActivity.startTime} - ${nextActivity.endTime}`
                      : "Rien de prévu"}
                  </div>
                </div>
                <div className="rounded-2xl bg-white border border-gray-200 p-5">
                  <div className="text-xs text-gray-400 mb-1">Total</div>
                  <div className="text-2xl font-bold text-gray-900">{activities.length}</div>
                  <div className="text-xs text-gray-500">planifiées</div>
                </div>
              </div>

              <div className="rounded-2xl bg-white border border-gray-200 p-5">
                <h3 className="font-semibold text-gray-900 mb-3">Activités du jour</h3>
                {todayActivities.length === 0 ? (
                  <div className="text-sm text-gray-400">Aucune activité aujourd&apos;hui.</div>
                ) : (
                  <div className="space-y-2">
                    {todayActivities.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between rounded-lg border border-gray-100 p-3"
                      >
                        <div>
                          <div className="font-medium text-gray-900 text-sm">{a.title}</div>
                          <div className="text-xs text-gray-500">
                            {a.startTime} - {a.endTime} · {CATEGORY_LABELS[a.category]}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={() => {
                              setEditing(a);
                              setModalOpen(true);
                            }}
                            className="text-xs text-indigo-600 hover:underline"
                          >
                            Modifier
                          </button>
                          <button
                            onClick={() => deleteActivity(a.id)}
                            className="text-xs text-red-600 hover:underline"
                          >
                            Supprimer
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="rounded-2xl bg-white border border-gray-200 p-5">
                <h3 className="font-semibold text-gray-900 mb-3">
                  Vue d&apos;ensemble par catégorie
                </h3>
                <div className="flex flex-wrap gap-2">
                  {Object.keys(counts).length === 0 && (
                    <span className="text-sm text-gray-400">Aucune donnée.</span>
                  )}
                  {Object.entries(counts).map(([c, n]) => (
                    <span
                      key={c}
                      className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-medium"
                    >
                      {CATEGORY_LABELS[c as keyof typeof CATEGORY_LABELS] ?? c}: {n}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-gray-900">Planning hebdomadaire</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() =>
                        setWeekBase((d) =>
                          new Date((d ?? new Date()).getTime() - 7 * 86400000)
                        )
                      }
                      className="px-2 py-1 text-xs border rounded-lg"
                    >
                      Précédent
                    </button>
                    <button
                      onClick={() => setWeekBase(new Date())}
                      className="px-2 py-1 text-xs border rounded-lg"
                    >
                      Aujourd&apos;hui
                    </button>
                    <button
                      onClick={() =>
                        setWeekBase((d) =>
                          new Date((d ?? new Date()).getTime() + 7 * 86400000)
                        )
                      }
                      className="px-2 py-1 text-xs border rounded-lg"
                    >
                      Suivant
                    </button>
                  </div>
                </div>
                {weekBase && (
                  <WeeklyGrid
                    activities={activities}
                    baseDate={weekBase}
                    onEdit={(a) => {
                      setEditing(a);
                      setModalOpen(true);
                    }}
                  />
                )}
              </div>
            </div>
          )}

          {view === "week" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold text-gray-900">Planning hebdomadaire</h1>
                <div className="flex gap-2">
                  <button
                    onClick={() =>
                      setWeekBase((d) => new Date((d ?? new Date()).getTime() - 7 * 86400000))
                    }
                    className="px-3 py-2 text-sm border rounded-lg"
                  >
                    Précédent
                  </button>
                  <button
                    onClick={() => setWeekBase(new Date())}
                    className="px-3 py-2 text-sm border rounded-lg"
                  >
                    Aujourd&apos;hui
                  </button>
                  <button
                    onClick={() =>
                      setWeekBase((d) => new Date((d ?? new Date()).getTime() + 7 * 86400000))
                    }
                    className="px-3 py-2 text-sm border rounded-lg"
                  >
                    Suivant
                  </button>
                  <button
                    onClick={() => {
                      setEditing(null);
                      setModalOpen(true);
                    }}
                    className="px-3 py-2 text-sm bg-indigo-600 text-white rounded-lg"
                  >
                    + Ajouter
                  </button>
                </div>
              </div>
              {weekBase && (
                <WeeklyGrid
                  activities={activities}
                  baseDate={weekBase}
                  onEdit={(a) => {
                    setEditing(a);
                    setModalOpen(true);
                  }}
                />
              )}
            </div>
          )}

          {view === "voice" && (
            <VoicePanel
              activities={activities}
              onAdd={addActivity}
              onMove={moveByTitle}
              onDelete={deleteByTitle}
            />
          )}
        </div>
      </main>

      <ActivityModal
        open={modalOpen}
        initial={editing}
        onClose={() => setModalOpen(false)}
        onSave={(a) => {
          if (editing) updateActivity(a);
          else addActivity(a);
        }}
        onDelete={deleteActivity}
      />
    </div>
  );
}
