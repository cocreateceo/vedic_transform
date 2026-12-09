"use client";

import { useState, useMemo } from "react";
import { apiFetch } from "@/lib/api";
import { isDemoMode } from "@/lib/demo-mode";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  Heart,
  Zap,
  Brain,
  Moon,
  Send,
  TrendingUp,
  BarChart3,
} from "lucide-react";
import { MoodGlyph } from "@/components/features/daily/page-glyphs";

interface MoodLog {
  id: string;
  userId: string;
  logDate: string;
  moodScore: number;
  energy: number | null;
  stress: number | null;
  sleepQuality: number | null;
  notes: string | null;
  createdAt: string;
}

const MOOD_EMOJIS = [
  { value: 1, emoji: "\u{1F61E}", label: "Bad" },
  { value: 2, emoji: "\u{1F610}", label: "Low" },
  { value: 3, emoji: "\u{1F642}", label: "Okay" },
  { value: 4, emoji: "\u{1F60A}", label: "Good" },
  { value: 5, emoji: "\u{1F929}", label: "Great" },
];

export function MoodPageClient({
  initialLogs,
}: {
  initialLogs: MoodLog[];
}) {
  const [logs, setLogs] = useState<MoodLog[]>(initialLogs);
  const [moodScore, setMoodScore] = useState<number>(0);
  const [energy, setEnergy] = useState<number>(0);
  const [stress, setStress] = useState<number>(0);
  const [sleepQuality, setSleepQuality] = useState<number>(0);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);

  const handleSubmit = async () => {
    if (moodScore === 0) return;
    setSubmitting(true);
    setSaveFailed(false);
    try {
      const newLog = await apiFetch("/data/mood", {
        method: "POST",
        body: JSON.stringify({
          moodScore,
          energy: energy || null,
          stress: stress || null,
          sleepQuality: sleepQuality || null,
          notes: notes.trim() || null,
        }),
      });
      if (newLog) {
        setLogs((prev) => {
          const filtered = prev.filter(
            (l) =>
              new Date(l.logDate).toDateString() !==
              new Date(newLog.logDate).toDateString()
          );
          return [newLog, ...filtered];
        });
        setSubmitted(true);
        setTimeout(() => setSubmitted(false), 3000);
      }
    } catch (err) {
      console.error("Failed to save mood:", err);
      setSaveFailed(true);
    } finally {
      setSubmitting(false);
    }
  };

  // Chart data
  const chartData = useMemo(() => {
    return [...logs]
      .sort(
        (a, b) =>
          new Date(a.logDate).getTime() - new Date(b.logDate).getTime()
      )
      .map((log) => ({
        date: new Date(log.logDate).toLocaleDateString("en-US", {
          month: "short",
          day: "numeric",
        }),
        Mood: log.moodScore,
        Energy: log.energy ?? undefined,
        Stress: log.stress ?? undefined,
        Sleep: log.sleepQuality ?? undefined,
      }));
  }, [logs]);

  // Weekly averages
  const weeklyAvg = useMemo(() => {
    const last7 = logs.filter((l) => {
      const d = new Date(l.logDate);
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      return d >= weekAgo;
    });
    if (last7.length === 0) return null;
    const avg = (arr: number[]) =>
      arr.length > 0
        ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1)
        : "-";
    return {
      mood: avg(last7.map((l) => l.moodScore)),
      energy: avg(last7.filter((l) => l.energy != null).map((l) => l.energy!)),
      stress: avg(last7.filter((l) => l.stress != null).map((l) => l.stress!)),
      sleep: avg(
        last7
          .filter((l) => l.sleepQuality != null)
          .map((l) => l.sleepQuality!)
      ),
      entries: last7.length,
    };
  }, [logs]);

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Page Header */}
      <div className="flex items-center gap-4">
        <MoodGlyph />
        <div>
          <h1 className="text-3xl font-bold text-[var(--color-text-primary)]">
            Mood Tracker
          </h1>
          <p className="text-[var(--color-text-secondary)] mt-1">
            Track your emotional well-being on your transformation journey
          </p>
        </div>
      </div>

      {/* Daily Check-in Card */}
      <div className="glass-card p-6 md:p-8 space-y-6">
        <h2 className="text-lg font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
          <Send className="h-5 w-5 text-[var(--color-secondary)]" />
          Daily Check-in
        </h2>

        {/* Each question is a labelled radio group: every choice has a
            name (not only an emoji or a number), and the 1–5 scales name
            their ends. */}
        <ScaleQuestion
          id="mood"
          icon={<Heart className="h-4 w-4" aria-hidden="true" />}
          question="Mood: how are you feeling?"
          options={MOOD_EMOJIS.map((m) => ({ value: m.value, face: m.emoji, label: m.label }))}
          value={moodScore}
          onChange={setMoodScore}
        />
        <ScaleQuestion
          id="energy"
          icon={<Zap className="h-4 w-4" aria-hidden="true" />}
          question="Energy"
          options={numbered(["Drained", "Low", "Steady", "Good", "Vibrant"])}
          ends={["1 = drained", "5 = vibrant"]}
          value={energy}
          onChange={setEnergy}
        />
        <ScaleQuestion
          id="stress"
          icon={<Brain className="h-4 w-4" aria-hidden="true" />}
          question="Stress"
          options={numbered(["Calm", "Mild", "Moderate", "High", "Overwhelmed"])}
          ends={["1 = calm", "5 = overwhelmed"]}
          value={stress}
          onChange={setStress}
        />
        <ScaleQuestion
          id="sleep"
          icon={<Moon className="h-4 w-4" aria-hidden="true" />}
          question="Sleep quality"
          options={numbered(["Poor", "Restless", "Fair", "Good", "Restful"])}
          ends={["1 = poor", "5 = restful"]}
          value={sleepQuality}
          onChange={setSleepQuality}
        />

        {/* Notes */}
        <div className="space-y-2">
          <label htmlFor="mood-notes" className="text-sm font-medium text-[var(--color-text-primary)]">
            Notes (optional)
          </label>
          <textarea
            id="mood-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="How are you feeling today? Any observations..."
            rows={3}
            className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-card-bg)] px-4 py-3 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/50 resize-none"
          />
        </div>

        {/* Submit */}
        <button
          onClick={handleSubmit}
          disabled={moodScore === 0 || submitting}
          className={`w-full rounded-xl py-3 px-6 font-semibold transition-all disabled:cursor-not-allowed ${
            moodScore === 0
              ? "bg-gray-200 text-gray-600"
              : "bg-orange-700 text-white hover:bg-orange-800"
          }`}
        >
          {submitting
            ? "Saving..."
            : submitted
              ? "Saved!"
              : moodScore === 0
                ? "Select a mood to log"
                : "Log Today's Mood"}
        </button>
        {saveFailed && (
          <p role="alert" className="text-sm text-red-700">
            {isDemoMode()
              ? "The preview can't save check-ins. Create a free account to keep a mood record."
              : "Your check-in wasn't saved. Your answers are still selected; try again."}
          </p>
        )}
      </div>

      {/* Weekly Averages */}
      {weeklyAvg && (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
            <BarChart3 className="h-5 w-5 text-[var(--color-secondary)]" />
            Weekly Averages
            <span className="text-sm font-normal text-[var(--color-text-muted)]">
              ({weeklyAvg.entries} entries)
            </span>
          </h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              {
                label: "Mood",
                value: weeklyAvg.mood,
                icon: Heart,
                color: "text-[var(--color-primary)]",
              },
              {
                label: "Energy",
                value: weeklyAvg.energy,
                icon: Zap,
                color: "text-amber-400",
              },
              {
                label: "Stress",
                value: weeklyAvg.stress,
                icon: Brain,
                color: "text-red-400",
              },
              {
                label: "Sleep",
                value: weeklyAvg.sleep,
                icon: Moon,
                color: "text-indigo-400",
              },
            ].map((stat) => (
              <div key={stat.label} className="glass-card p-4 text-center space-y-1">
                <stat.icon className={`h-5 w-5 mx-auto ${stat.color}`} />
                <p className="text-2xl font-bold text-[var(--color-text-primary)]">
                  {stat.value}
                </p>
                <p className="text-xs text-[var(--color-text-muted)]">
                  {stat.label}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Mood Trend Chart */}
      {chartData.length > 1 && (
        <div className="glass-card p-6 space-y-4">
          <h2 className="text-lg font-semibold text-[var(--color-text-primary)] flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-[var(--color-secondary)]" />
            Mood Trends
          </h2>
          <div className="chart-container">
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={chartData}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="var(--color-border)"
                />
                <XAxis
                  dataKey="date"
                  stroke="var(--color-text-muted)"
                  fontSize={12}
                />
                <YAxis
                  domain={[1, 5]}
                  ticks={[1, 2, 3, 4, 5]}
                  stroke="var(--color-text-muted)"
                  fontSize={12}
                />
                <Tooltip
                  contentStyle={{
                    background: "var(--color-bg-surface)",
                    border: "1px solid var(--color-border)",
                    borderRadius: "12px",
                    color: "var(--color-text-primary)",
                  }}
                />
                <Legend />
                <Line
                  type="monotone"
                  dataKey="Mood"
                  stroke="#FF9933"
                  strokeWidth={2}
                  dot={{ r: 4 }}
                  activeDot={{ r: 6 }}
                />
                <Line
                  type="monotone"
                  dataKey="Energy"
                  stroke="#f59e0b"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="Stress"
                  stroke="#ef4444"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
                <Line
                  type="monotone"
                  dataKey="Sleep"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={{ r: 3 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}

      {/* Empty state */}
      {chartData.length === 0 && (
        <div className="glass-card p-8 text-center space-y-2">
          <Heart className="h-12 w-12 mx-auto text-[var(--color-text-muted)]" />
          <p className="text-[var(--color-text-secondary)]">
            No mood data yet. Start your first check-in above!
          </p>
        </div>
      )}
    </div>
  );
}

const numbered = (names: string[]) =>
  names.map((label, i) => ({ value: i + 1, face: String(i + 1), label }));

function ScaleQuestion({
  id,
  icon,
  question,
  options,
  ends,
  value,
  onChange,
}: {
  id: string;
  icon: React.ReactNode;
  question: string;
  options: { value: number; face: string; label: string }[];
  ends?: [string, string];
  value: number;
  onChange: (v: number) => void;
}) {
  const labelId = `${id}-question`;
  return (
    <div className="space-y-2">
      <p id={labelId} className="flex items-center gap-2 text-sm font-medium text-[var(--color-text-primary)]">
        {icon} {question}
      </p>
      <div role="radiogroup" aria-labelledby={labelId} className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = value === o.value;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={on}
              aria-label={`${o.label} (${o.value} of 5)`}
              onClick={() => onChange(o.value)}
              className={`flex min-w-14 flex-col items-center gap-1 rounded-xl border px-3 py-2 transition-all ${
                on
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)]/15 shadow-md ring-2 ring-[var(--color-primary)]/40"
                  : "border-[var(--color-border)] bg-[var(--color-card-bg)] hover:border-[var(--color-primary)]/50"
              }`}
            >
              <span className="text-xl font-bold text-[var(--color-text-primary)]" aria-hidden="true">{o.face}</span>
              <span className="text-xs text-[var(--color-text-secondary)]" aria-hidden="true">{o.label}</span>
            </button>
          );
        })}
      </div>
      {ends && (
        <p className="flex max-w-xs justify-between text-xs text-[var(--color-text-secondary)]" aria-hidden="true">
          <span>{ends[0]}</span>
          <span>{ends[1]}</span>
        </p>
      )}
    </div>
  );
}
