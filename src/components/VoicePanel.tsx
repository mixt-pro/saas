"use client";

import { useState, useRef, useEffect } from "react";
import { Activity, CATEGORY_LABELS, dayLabel } from "@/lib/types";
import { parseCommand, ParsedIntent } from "@/lib/parse";

interface SpeechResult {
  isFinal: boolean;
  0: { transcript: string };
}

interface SpeechResultEvent {
  resultIndex: number;
  results: SpeechResult[];
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((e: SpeechResultEvent) => void) | null;
  onend: (() => void) | null;
  onerror: ((e: { error?: string }) => void) | null;
  start(): void;
  stop(): void;
}

interface SpeechRecognitionWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionInstance;
  webkitSpeechRecognition?: new () => SpeechRecognitionInstance;
}

export default function VoicePanel({
  activities,
  onAdd,
  onMove,
  onDelete,
}: {
  activities: Activity[];
  onAdd: (a: Omit<Activity, "id"> & { id?: string }) => void;
  onMove: (title: string, newTime: string) => void;
  onDelete: (title: string) => void;
}) {
  const [supported, setSupported] = useState<boolean | null>(null);
  const [listening, setListening] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [interim, setInterim] = useState("");
  const [text, setText] = useState("");
  const [intent, setIntent] = useState<ParsedIntent | null>(null);
  const [status, setStatus] = useState("");
  const recRef = useRef<SpeechRecognitionInstance | null>(null);

  useEffect(() => {
    const w = window as SpeechRecognitionWindow;
    const SRImpl = w.SpeechRecognition || w.webkitSpeechRecognition;
    // Browser capability check after mount.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setSupported(!!SRImpl);
  }, []);

  function startListening() {
    const w = window as SpeechRecognitionWindow;
    const SRImpl = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!SRImpl) {
      setSupported(false);
      return;
    }
    const rec = new SRImpl();
    rec.lang = "fr-FR";
    rec.interimResults = true;
    rec.continuous = false;
    rec.onresult = (e: SpeechResultEvent) => {
      let finalT = "";
      let interimT = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) finalT += r[0].transcript;
        else interimT += r[0].transcript;
      }
      if (finalT) setTranscript((prev) => (prev ? prev + " " : "") + finalT.trim());
      setInterim(interimT);
    };
    rec.onend = () => {
      setListening(false);
      setInterim("");
    };
    rec.onerror = (e: { error?: string }) => {
      setStatus("Erreur du micro : " + (e.error || "inconnue"));
      setListening(false);
    };
    recRef.current = rec;
    rec.start();
    setListening(true);
    setStatus("Écoute en cours...");
  }

  function stopListening() {
    recRef.current?.stop();
    setListening(false);
  }

  function runParse(input: string) {
    const i = parseCommand(input);
    setIntent(i);
    setStatus("");
  }

  function handleConfirm() {
    if (!intent) return;
    if (intent.type === "add") {
      onAdd(intent.activity);
      setStatus("Enregistré : " + intent.activity.title);
    } else if (intent.type === "move") {
      onMove(intent.title, intent.newTime);
      setStatus("Déplacé : " + intent.title);
    } else if (intent.type === "delete") {
      onDelete(intent.title);
      setStatus("Supprimé : " + intent.title);
    } else if (intent.type === "query") {
      setStatus(intent.summary);
    }
    setIntent(null);
    setTranscript("");
    setText("");
  }

  const queryDate = intent?.type === "query" ? intent.date : null;
  const queryActivities = queryDate
    ? activities.filter((a) => {
        const qDay = intent && intent.type === "query" ? intent.day : "";
        return a.date === queryDate || (a.repeat === "weekly" && a.day === qDay);
      })
    : [];

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="text-center">
        <h2 className="text-xl font-semibold text-gray-900">Assistant vocal</h2>
        <p className="text-sm text-gray-500 mt-1">
          Appuyez sur le micro et énoncez une commande en français.
        </p>
      </div>

      {/* Microphone button */}
      <button
        onClick={listening ? stopListening : startListening}
        className={`h-28 w-28 rounded-full flex items-center justify-center text-4xl shadow-lg transition ${
          listening
            ? "bg-red-500 text-white animate-pulse"
            : "bg-indigo-600 text-white hover:bg-indigo-700"
        }`}
        aria-label="Microphone"
      >
        {listening ? "⏹" : "🎙️"}
      </button>

      {supported === false && (
        <div className="max-w-md text-center text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
          La reconnaissance vocale n&apos;est pas prise en charge par ce navigateur. Utilisez le
          champ de texte ci-dessous.
        </div>
      )}

      {/* Transcript */}
      <div className="w-full max-w-2xl">
        <div className="rounded-xl border border-gray-200 bg-white p-4 min-h-[60px]">
          <div className="text-xs text-gray-400 mb-1">Parole reconnue</div>
          <div className="text-gray-900">
            {transcript || interim ? (
              <>
                <span>{transcript}</span>{" "}
                <span className="text-gray-400 italic">{interim}</span>
              </>
            ) : (
              <span className="text-gray-300">Rien pour l&apos;instant...</span>
            )}
          </div>
        </div>
      </div>

      {/* Text input alternative */}
      <div className="w-full max-w-2xl flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ou tapez une commande ici..."
          className="flex-1 rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              const v = text.trim() || transcript.trim();
              if (v) runParse(v);
            }
          }}
        />
        <button
          onClick={() => {
            const v = text.trim() || transcript.trim();
            if (v) runParse(v);
          }}
          className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm hover:bg-indigo-700"
        >
          Analyser
        </button>
      </div>

      {transcript.trim() && !intent && (
        <button
          onClick={() => runParse(transcript.trim())}
          className="px-4 py-2 rounded-lg border border-indigo-200 text-indigo-700 text-sm hover:bg-indigo-50"
        >
          Utiliser la parole reconnue
        </button>
      )}

      {/* Confirmation / result */}
      {intent && (
        <div className="w-full max-w-2xl rounded-xl border border-indigo-200 bg-indigo-50 p-4">
          <div className="text-sm text-indigo-900 mb-2">{intent.summary}</div>

          {intent.type === "add" && (
            <div className="text-xs text-indigo-700 mb-3">
              {intent.activity.title} · {CATEGORY_LABELS[intent.activity.category]} ·{" "}
              {dayLabel(intent.activity.day)} {intent.activity.date} ·{" "}
              {intent.activity.startTime}-{intent.activity.endTime}
              {intent.activity.repeat === "weekly" ? " (chaque semaine)" : ""}
            </div>
          )}

          {intent.type === "query" && (
            <div className="mb-3">
              {queryActivities.length === 0 ? (
                <div className="text-sm text-gray-600">Aucune activité.</div>
              ) : (
                <ul className="text-sm text-gray-700 space-y-1">
                  {queryActivities.map((a) => (
                    <li key={a.id}>
                      {a.startTime}-{a.endTime} {a.title} ({CATEGORY_LABELS[a.category]})
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          <div className="flex gap-2">
            {intent.type !== "query" && (
              <button
                onClick={handleConfirm}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm hover:bg-indigo-700"
              >
                Confirmer
              </button>
            )}
            {intent.type === "query" && (
              <button
                onClick={() => setIntent(null)}
                className="px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm hover:bg-indigo-700"
              >
                OK
              </button>
            )}
            <button
              onClick={() => setIntent(null)}
              className="px-4 py-2 rounded-lg text-gray-600 text-sm hover:bg-gray-100"
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {status && <div className="text-sm text-gray-600">{status}</div>}

      <div className="w-full max-w-2xl text-xs text-gray-400">
        Exemples : « Ajoute une réunion demain de 14h à 15h. » · « Ajoute du sport chaque lundi à
        18h. » · « Qu&apos;est-ce que j&apos;ai demain ? » · « Déplace ma séance d&apos;étude à 19h. »
      </div>
    </div>
  );
}
