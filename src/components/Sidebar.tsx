"use client";

type View = "dashboard" | "week" | "voice";

export default function Sidebar({
  view,
  setView,
}: {
  view: View;
  setView: (v: View) => void;
}) {
  const items: { id: View; label: string; icon: string }[] = [
    { id: "dashboard", label: "Tableau de bord", icon: "🏠" },
    { id: "week", label: "Hebdomadaire", icon: "📅" },
    { id: "voice", label: "Vocal", icon: "🎙️" },
  ];
  return (
    <aside className="w-60 shrink-0 border-r border-gray-200 bg-white flex flex-col">
      <div className="px-5 py-5 flex items-center gap-2">
        <div className="h-8 w-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center font-bold">
          V
        </div>
        <span className="font-semibold text-gray-900">Planificateur Vocal</span>
      </div>
      <nav className="px-3 flex flex-col gap-1">
        {items.map((it) => (
          <button
            key={it.id}
            onClick={() => setView(it.id)}
            className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition ${
              view === it.id
                ? "bg-indigo-50 text-indigo-700"
                : "text-gray-600 hover:bg-gray-100"
            }`}
          >
            <span>{it.icon}</span>
            {it.label}
          </button>
        ))}
      </nav>
      <div className="mt-auto px-5 py-4 text-xs text-gray-400">
        Enregistré localement dans votre navigateur.
      </div>
    </aside>
  );
}
