"use client";

import { Activity, CATEGORY_COLORS, HOURS, dayLabel } from "@/lib/types";
import { weekDates, timeToMinutes } from "@/lib/dates";

export default function WeeklyGrid({
  activities,
  baseDate,
  onEdit,
}: {
  activities: Activity[];
  baseDate: Date;
  onEdit: (a: Activity) => void;
}) {
  const days = weekDates(baseDate);

  // filter activities for this week: concrete date in week OR recurring weekly matching day
  const weekDatesSet = new Set(days.map((d) => d.date));
  const visible = activities.filter((a) => {
    if (weekDatesSet.has(a.date)) return true;
    if (a.repeat === "weekly") return true;
    return false;
  });

  function activitiesForDay(day: string): Activity[] {
    return visible.filter((a) => a.day === day);
  }

  return (
    <div className="overflow-auto rounded-xl border border-gray-200 bg-white">
      <div className="min-w-[900px]">
        <div className="grid grid-cols-8 border-b border-gray-200 bg-gray-50">
          <div className="p-2 text-xs text-gray-400" />
          {days.map((d) => (
            <div key={d.date} className="p-2 text-center">
              <div className="text-xs font-semibold text-gray-700">
                {dayLabel(d.day).slice(0, 3)}
              </div>
              <div className="text-[11px] text-gray-400">{d.date.slice(5)}</div>
            </div>
          ))}
        </div>
        <div className="relative">
          {HOURS.map((h) => (
            <div key={h} className="grid grid-cols-8 border-b border-gray-100">
              <div className="p-2 text-[11px] text-gray-400 text-right">
                {String(h).padStart(2, "0")}:00
              </div>
              {days.map((d) => (
                <div key={d.date + h} className="relative h-12 border-l border-gray-100" />
              ))}
            </div>
          ))}
          {/* activity blocks */}
          {days.map((d, di) => {
            const colLeft = ((di + 1) / 8) * 100;
            const colWidth = (1 / 8) * 100;
            return activitiesForDay(d.day).map((a) => {
              // for recurring, show every week; for concrete, only if date in this week
              if (a.repeat !== "weekly" && a.date !== d.date) return null;
              const startMin = timeToMinutes(a.startTime);
              const endMin = timeToMinutes(a.endTime);
              const baseMin = 6 * 60;
              const top = ((startMin - baseMin) / 60) * 48; // 48px per hour
              const height = ((endMin - startMin) / 60) * 48;
              if (top < 0 || height <= 0) return null;
              return (
                <div
                  key={a.id + d.date}
                  className={`absolute rounded-lg border px-2 py-1 text-[11px] font-medium cursor-pointer shadow-sm ${CATEGORY_COLORS[a.category]}`}
                  style={{
                    left: `calc(${colLeft}% + 4px)`,
                    width: `calc(${colWidth}% - 8px)`,
                    top: `${top}px`,
                    height: `${Math.max(height, 18)}px`,
                  }}
                  onClick={() => onEdit(a)}
                  title={`${a.title} ${a.startTime}-${a.endTime}`}
                >
                  <div className="truncate">{a.title}</div>
                  <div className="truncate opacity-70">
                    {a.startTime}-{a.endTime}
                  </div>
                </div>
              );
            });
          })}
        </div>
      </div>
    </div>
  );
}
