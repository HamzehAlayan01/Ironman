"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

const AXIS = { stroke: "#6b7480", fontSize: 11, tickLine: false, axisLine: false } as const;
const TIP = {
  contentStyle: { background: "#0c1016", border: "1px solid rgba(255,255,255,0.08)", borderRadius: 12, fontSize: 12 },
  labelStyle: { color: "#e6eaf2", fontWeight: 700 },
};

export function WeightChart({
  data,
  color,
}: {
  data: { label: string; weight: number | null; avg7: number | null; target: number }[];
  color: string;
}) {
  const vals = data.flatMap((d) => [d.weight, d.avg7, d.target]).filter((v): v is number => v != null);
  const lo = Math.floor(Math.min(...vals) - 1);
  const hi = Math.ceil(Math.max(...vals) + 0.5);
  return (
    <ResponsiveContainer width="100%" height={240}>
      <ComposedChart data={data} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
        <XAxis dataKey="label" {...AXIS} interval="preserveStartEnd" minTickGap={40} />
        <YAxis domain={[lo, hi]} {...AXIS} allowDecimals={false} />
        <Tooltip {...TIP} formatter={(v) => (v == null ? "—" : `${v} kg`)} />
        <Line dataKey="target" name="Target" stroke="#8a94a8" strokeWidth={1.5} strokeDasharray="5 4" dot={false} isAnimationActive={false} />
        <Line dataKey="weight" name="Weigh-in" stroke="none" dot={{ r: 2, fill: "#7c8693" }} activeDot={{ r: 4 }} isAnimationActive={false} />
        <Line dataKey="avg7" name="7-day avg" stroke={color} strokeWidth={3} dot={false} connectNulls isAnimationActive={false} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function KmChart({
  data,
}: {
  data: { label: string; plannedKm: number; actualKm: number; past: boolean; current: boolean }[];
}) {
  const colorFor = (d: (typeof data)[number]) => {
    if (!d.past && !d.current) return "rgba(255,255,255,0.05)";
    const r = d.plannedKm ? d.actualKm / d.plannedKm : 1;
    if (d.current) return "#5fb4ff";
    if (r >= 0.9) return "#3ddc84";
    if (r >= 0.6) return "#f0a43a";
    return "#ef4565";
  };
  return (
    <ResponsiveContainer width="100%" height={210}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: -22, bottom: 0 }} barGap={1}>
        <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
        <XAxis dataKey="label" {...AXIS} interval={1} />
        <YAxis {...AXIS} />
        <Tooltip {...TIP} cursor={{ fill: "#ffffff08" }} formatter={(v) => `${v} km`} />
        <Bar dataKey="plannedKm" name="Planned" fill="rgba(255,255,255,0.10)" radius={[4, 4, 0, 0]} isAnimationActive={false} />
        <Bar dataKey="actualKm" name="Actual" radius={[4, 4, 0, 0]} isAnimationActive={false}>
          {data.map((d) => (
            <Cell key={d.label} fill={colorFor(d)} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

export function XpChart({
  data,
  thresholds,
}: {
  data: { label: string; points: number }[];
  thresholds: { label: string; points: number }[];
}) {
  const max = Math.max(...data.map((d) => d.points), 0);
  const visible = thresholds.filter((t) => t.points <= Math.max(max * 1.6, thresholds[0]?.points ?? 0));
  return (
    <ResponsiveContainer width="100%" height={200}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="xp" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#e8ecf0" stopOpacity={0.25} />
            <stop offset="100%" stopColor="#e8ecf0" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
        <XAxis dataKey="label" {...AXIS} minTickGap={40} />
        <YAxis {...AXIS} />
        <Tooltip {...TIP} formatter={(v) => `${Number(v).toLocaleString()} XP`} />
        {visible.map((t) => (
          <ReferenceLine
            key={t.label}
            y={t.points}
            stroke="#6e757e"
            strokeDasharray="3 3"
            label={{ value: t.label, fill: "#9aa3ad", fontSize: 11, position: "insideTopLeft" }}
          />
        ))}
        <Area dataKey="points" stroke="#e8ecf0" strokeWidth={2} fill="url(#xp)" isAnimationActive={false} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

// greyscale + dash patterns: minimal, still tellable apart
const LIFT_STYLES = [
  { stroke: "#f2f4f6" },
  { stroke: "#f2f4f6", dash: "5 4" },
  { stroke: "#a6adb5" },
  { stroke: "#a6adb5", dash: "5 4" },
  { stroke: "#6b737c" },
  { stroke: "#6b737c", dash: "5 4" },
];

export function StrengthChart({ rows, lifts }: { rows: Record<string, string | number>[]; lifts: string[] }) {
  return (
    <ResponsiveContainer width="100%" height={230}>
      <LineChart data={rows} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
        <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
        <XAxis dataKey="label" {...AXIS} minTickGap={30} />
        <YAxis {...AXIS} />
        <Tooltip {...TIP} />
        <Legend wrapperStyle={{ fontSize: 11 }} />
        {lifts.map((l, i) => (
          <Line
            key={l}
            dataKey={l}
            stroke={LIFT_STYLES[i % LIFT_STYLES.length].stroke}
            strokeDasharray={LIFT_STYLES[i % LIFT_STYLES.length].dash}
            strokeWidth={2}
            dot={{ r: 2 }}
            connectNulls
            isAnimationActive={false}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
