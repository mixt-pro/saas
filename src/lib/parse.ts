import { Activity, Category, CATEGORY_LABELS, dayLabel } from "./types";
import { toISODate, addDays, nextOccurrence, dayName, timeToMinutes, minutesToTime } from "./dates";

export type ParsedIntent =
  | { type: "add"; activity: Omit<Activity, "id">; summary: string }
  | { type: "query"; date: string; day: string; summary: string }
  | { type: "move"; title: string; newTime: string; summary: string }
  | { type: "delete"; title: string; summary: string }
  | { type: "unknown"; summary: string };

const DAY_NAMES = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"];

const FR_DAY_TO_EN: Record<string, string> = {
  lundi: "Monday",
  mardi: "Tuesday",
  mercredi: "Wednesday",
  jeudi: "Thursday",
  vendredi: "Friday",
  samedi: "Saturday",
  dimanche: "Sunday",
  lun: "Monday",
  mar: "Tuesday",
  mer: "Wednesday",
  jeu: "Thursday",
  ven: "Friday",
  sam: "Saturday",
  dim: "Sunday",
};

function fold(s: string): string {
  return s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function compact(s: string): string {
  return fold(s).replace(/[^a-z0-9]+/g, " ").trim();
}

function capitalize(s: string): string {
  s = s.trim();
  if (!s) return s;
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

function canonDay(token: string): string {
  const t = fold(token);
  const base = t.endsWith("s") ? t.slice(0, -1) : t;
  if (FR_DAY_TO_EN[base]) return FR_DAY_TO_EN[base];
  const idx = DAY_NAMES.indexOf(base);
  if (idx >= 0) return capitalize(base);
  return capitalize(t);
}

export function parseTimeToken(tok: string): string | null {
  let t = fold(tok).replace(/\./g, "").replace(/\s+/g, "");
  if (!t) return null;
  if (t === "midi") return "12:00";
  if (t === "minuit") return "00:00";
  if (t === "midietdemi") return "12:30";

  const hadMarker = /[h:]/.test(t);
  t = t.replace(/h(\d{2})(am|pm)?$/, ":$1$2").replace(/h(am|pm)?$/, "$1");

  const m = t.match(/^(\d{1,2})(?::(\d{2}))?(am|pm)?$/);
  if (!m) return null;

  let h = parseInt(m[1], 10);
  const mm = m[2] ? parseInt(m[2], 10) : 0;
  const ap = m[3];

  if (ap === "pm" && h < 12) h += 12;
  if (ap === "am" && h === 12) h = 0;
  if (!ap && !hadMarker && h >= 1 && h <= 6) h += 12;

  if (h > 23 || mm > 59) return null;
  return `${pad(h)}:${pad(mm)}`;
}

function extractTimes(text: string): { start: string | null; end: string | null; rest: string } {
  let start: string | null = null;
  let end: string | null = null;
  let rest = text;

  // "de 14h à 15h", "entre 16h et 17h", "14h-15h", "4pm to 5pm"
  const rangeRe =
    /(?:de\s+|des\s+|du\s+|entre\s+|depuis\s+|from\s+)?(\d{1,2}(?:[:h]\d{2})?\s*(?:h|am|pm)?)\s*(?:à|a|jusqu'à|jusqua|until|to|-|–|et)\s*(\d{1,2}(?:[:h]\d{2})?\s*(?:h|am|pm)?)/i;
  const r = rest.match(rangeRe);
  if (r) {
    start = parseTimeToken(r[1]);
    end = parseTimeToken(r[2]);
    if (start && !/(am|pm)/i.test(r[1]) && /(am|pm)/i.test(r[2])) {
      const endAp = r[2].toLowerCase().match(/(am|pm)/);
      if (endAp) {
        const s2 = parseTimeToken(r[1].trim() + " " + endAp[1]);
        if (s2) start = s2;
      }
    }
    rest = rest.replace(r[0], " ");
  } else {
    // "à 16h", "at 4pm"
    const atRe = /(?:à|a|at)\s+(\d{1,2}(?:[:h]\d{2})?\s*(?:h|am|pm)?|midi|minuit)/i;
    const a = rest.match(atRe);
    if (a) {
      start = parseTimeToken(a[1]);
      rest = rest.replace(a[0], " ");
    }
  }

  // "pendant 2 heures", "pour 30 minutes"
  const durRe = /(?:pendant|durant|pour|for)\s+(\d+)\s*(heures?|hrs?|minutes?|mins?)/i;
  const d = rest.match(durRe);
  if (d && start && !end) {
    const n = parseInt(d[1], 10);
    const unit = fold(d[2]);
    const mins = unit.startsWith("h") ? n * 60 : n;
    end = minutesToTime(timeToMinutes(start) + mins);
    rest = rest.replace(d[0], " ");
  }

  if (start && !end) {
    end = minutesToTime(timeToMinutes(start) + 60);
  }

  return { start, end, rest };
}

function extractDay(text: string): {
  day: string | null;
  date: string;
  repeat: "none" | "weekly";
  rest: string;
  isEvery: boolean;
} {
  const c = compact(text);
  let rest = text;
  let isEvery = false;
  let repeat: "none" | "weekly" = "none";
  let day: string | null = null;

  const dayTokens =
    "(lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche|monday|tuesday|wednesday|thursday|friday|saturday|sunday)s?";
  const everyRe = new RegExp(`(?:chaque|tous les|toutes les|every)\\s+${dayTokens}`, "i");
  const ev = rest.match(everyRe);

  if (ev) {
    isEvery = true;
    repeat = "weekly";
    day = canonDay(ev[1]);
    rest = rest.replace(everyRe, " ");
  } else {
    const dayRe = new RegExp(`\\b${dayTokens}\\b`, "i");
    const dm = rest.match(dayRe);
    if (dm) {
      day = canonDay(dm[1]);
      rest = rest.replace(dayRe, " ");
    } else if (/\bdemain\b/.test(c)) {
      const d = addDays(new Date(), 1);
      rest = rest.replace(/\bdemain\b/i, " ");
      return { day: dayName(d), date: toISODate(d), repeat, rest, isEvery: false };
    } else if (/\baujourd hui\b|\baujourdhui\b|\btoday\b/.test(c)) {
      const d = new Date();
      rest = rest.replace(/\baujourd'?hui\b|\baujourdhui\b|\btoday\b/i, " ");
      return { day: dayName(d), date: toISODate(d), repeat, rest, isEvery: false };
    }
  }

  if (day) {
    const d = nextOccurrence(day);
    return { day, date: toISODate(d), repeat, rest, isEvery };
  }

  const d = new Date();
  return { day: dayName(d), date: toISODate(d), repeat, rest, isEvery: false };
}

function categoryFrom(text: string): Category {
  const t = compact(text);
  if (/etude|cours|classe|lecon|anglais|math|mathematique|devoir|examen|formation|study|class|lesson|english|homework|exam/.test(t))
    return "Study";
  if (/personnel|medecin|dentiste|dejeuner|diner|famille|ami|rdv|personal|doctor|lunch|family|friend|appointment/.test(t))
    return "Personal";
  if (/travail|reunion|rendez|bureau|projet|client|job|meeting|work|office|project/.test(t)) return "Work";
  if (/sport|exercice|gym|course a pied|foot|fitness|yoga|exercise|run|workout/.test(t)) return "Exercise";
  return "Other";
}

function cleanTitle(rest: string): string {
  let s = rest
    .replace(/s'?il vous pla[iî]t/gi, " ")
    .replace(
      /\b(je veux|je voudrais|je dois|je vais|il faut|please|add|ajoute|ajouter|ajoutez|planifie|planifier|cr[eé]e|creer|cr[eé]ez|note|noter|mets|mettre|programme|programmer|schedule|create|set|put|move|d[eé]place|deplace|d[eé]caler|decaler|supprime|efface|annule|delete|remove|cancel)\b/gi,
      " "
    );

  const determinerRe =
    /^(une|un|des|du|de|les|le|la|mes|ma|mon|tes|ta|ton|ses|sa|son|nos|notre|vos|votre|leurs|leur)\b\s*|^[ld]'\s*/i;
  let changed = true;
  while (changed) {
    const before = s;
    s = s.replace(determinerRe, "").trim();
    changed = s !== before;
  }

  s = s.replace(/\s+/g, " ").trim().replace(/[.,!?]+$/g, "").trim();
  s = s
    .replace(/\s+(?:de|du|des|d|a|à|au|aux|le|la|les|un|une|mon|ma|mes)$/i, "")
    .trim();
  if (!s) return "Activité";
  return capitalize(s);
}

export function parseCommand(input: string): ParsedIntent {
  const text = input.trim();
  if (!text) return { type: "unknown", summary: "Veuillez dire ou taper une commande." };

  const c = compact(text);

  // Query intent
  if (
    /(qu est ce que j ai|qu ai je|que ai je|j ai quoi|je fais quoi|quels sont mes|quelles sont mes|affiche|montre|voir mon planning|what do i have|do i have|show|list)/.test(
      c
    )
  ) {
    const dayInfo = extractDay(text);
    const day = dayInfo.day || dayName(new Date());
    return {
      type: "query",
      date: dayInfo.date,
      day,
      summary: `Affichage des activités pour ${dayLabel(day)}.`,
    };
  }

  // Delete intent
  if (/\b(supprime|supprimer|efface|effacer|enleve|annule|annuler|delete|remove|cancel)\b/.test(c)) {
    const rest = text
      .replace(/(?:supprime|supprimer|efface|effacer|enl[eè]ve|enleve|annule|annuler|delete|remove|cancel)\b/gi, " ")
      .trim();
    const title = cleanTitle(extractDay(rest).rest);
    return { type: "delete", title, summary: `Supprimer « ${title} » ?` };
  }

  // Move intent
  if (/\b(deplace|decale|bouge|change|move|deplacer|decaler)\b/.test(c)) {
    const timeMatch = text.match(/(?:à|a|at|vers|pour)\s*(\d{1,2}(?:[:h]\d{2})?\s*(?:h|am|pm)?)/i);
    const newTime = timeMatch ? parseTimeToken(timeMatch[1]) || "19:00" : "19:00";
    const rest = text
      .replace(/(?:d[eé]place|d[eé]placer|d[eé]cale|d[eé]caler|bouge|change|move)\b/gi, " ")
      .replace(/(?:à|a|at|vers|pour)\s*\d{1,2}(?:[:h]\d{2})?\s*(?:h|am|pm)?/i, " ")
      .replace(/(?:de|du|d|a|à|at|vers|pour)\s*\d{1,2}(?:[:h]\d{2})?\s*(?:h|am|pm)?/gi, " ")
      .trim();
    const title = cleanTitle(rest);
    return { type: "move", title, newTime, summary: `Déplacer « ${title} » à ${newTime} ?` };
  }

  // Add intent (default)
  const dayInfo = extractDay(text);
  const timeInfo = extractTimes(dayInfo.rest);
  const title = cleanTitle(timeInfo.rest);
  const category = categoryFrom(title + " " + text);
  const start = timeInfo.start || "09:00";
  const end = timeInfo.end || minutesToTime(timeToMinutes(start) + 60);

  const activity: Omit<Activity, "id"> = {
    title,
    date: dayInfo.date,
    day: dayInfo.day || dayName(new Date(dayInfo.date + "T00:00:00")),
    startTime: start,
    endTime: end,
    category,
    repeat: dayInfo.repeat,
  };

  const displayDay = dayLabel(activity.day);
  const when = dayInfo.isEvery ? `chaque ${displayDay}` : `${displayDay} ${dayInfo.date}`;
  return {
    type: "add",
    activity,
    summary: `Ajouter « ${title} » (${CATEGORY_LABELS[category]}) ${when} de ${start} à ${end} ?`,
  };
}
