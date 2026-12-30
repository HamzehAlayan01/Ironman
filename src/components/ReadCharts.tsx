"use client";

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const AXIS = { stroke: "#6f675b", fontSize: 11, tickLine: false, axisLine: false } as const;
const TIP = {
  contentStyle: { background: "#f1ece2", border: "1px solid rgba(25,22,18,0.15)", borderRadius: 2, fontSize: 12, color: "#191612" },
  labelStyle: { color: "#191612", fontWeight: 700 },
  cursor: { fill: "rgba(31,74,54,0.06)" },
};

/** Books finished per month against the three planned: the planned bar is a faint slot, the finished part green. */
export function BooksByMonth({ data, current }: { data: { name: string; planned: number; done: number }[]; current: number }) {
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: -28, bottom: 0 }} barGap={-14}>
        <CartesianGrid stroke="rgba(25,22,18,0.07)" vertical={false} />
        <XAxis dataKey="name" {...AXIS} interval={0} />
        <YAxis {...AXIS} allowDecimals={false} domain={[0, 3]} ticks={[0, 1, 2, 3]} />
        <Tooltip {...TIP} formatter={(v, n) => [`${v} book${v === 1 ? "" : "s"}`, n === "planned" ? "on the list" : "finished"]} />
        <Bar dataKey="planned" barSize={14} radius={[4, 4, 0, 0]} fill="rgba(31,74,54,0.12)" isAnimationActive={false} />
        <Bar dataKey="done" barSize={14} radius={[4, 4, 0, 0]} animationDuration={1100}>
          {data.map((d, i) => (
            <Cell key={d.name} fill={i + 1 === current ? "#1f4a36" : "#2f6b4f"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}

/** Pages read per week (Sat → Fri), the last twelve. */
export function PagesByWeek({ data }: { data: { label: string; pages: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: -22, bottom: 0 }}>
        <CartesianGrid stroke="rgba(25,22,18,0.07)" vertical={false} />
        <XAxis dataKey="label" {...AXIS} interval="preserveStartEnd" minTickGap={18} />
        <YAxis {...AXIS} allowDecimals={false} />
        <Tooltip {...TIP} formatter={(v) => [`${v} pages`, "that week"]} labelFormatter={(l) => `week of ${l}`} />
        <Bar dataKey="pages" barSize={16} radius={[4, 4, 0, 0]} animationDuration={1100}>
          {data.map((d, i) => (
            <Cell key={d.label} fill={i === data.length - 1 ? "#1f4a36" : "#9bb3a4"} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
