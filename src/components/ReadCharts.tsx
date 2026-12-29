"use client";

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

const AXIS = { stroke: "#8f92b8", fontSize: 11, tickLine: false, axisLine: false } as const;
const TIP = {
  contentStyle: { background: "#121630", border: "1px solid rgba(185,166,255,0.18)", borderRadius: 12, fontSize: 12, color: "#e9e6f4" },
  labelStyle: { color: "#e9e6f4", fontWeight: 700 },
  cursor: { fill: "rgba(185,166,255,0.06)" },
};

/** Books finished per month against the three planned: the planned bar is a faint slot, the lit part amber. */
export function BooksByMonth({ data, current }: { data: { name: string; planned: number; done: number }[]; current: number }) {
  return (
    <ResponsiveContainer width="100%" height={180}>
      <BarChart data={data} margin={{ top: 8, right: 4, left: -28, bottom: 0 }} barGap={-14}>
        <CartesianGrid stroke="rgba(233,230,244,0.05)" vertical={false} />
        <XAxis dataKey="name" {...AXIS} interval={0} />
        <YAxis {...AXIS} allowDecimals={false} domain={[0, 3]} ticks={[0, 1, 2, 3]} />
        <Tooltip {...TIP} formatter={(v, n) => [`${v} book${v === 1 ? "" : "s"}`, n === "planned" ? "on the list" : "finished"]} />
        <Bar dataKey="planned" barSize={14} radius={[4, 4, 0, 0]} fill="rgba(185,166,255,0.10)" isAnimationActive={false} />
        <Bar dataKey="done" barSize={14} radius={[4, 4, 0, 0]} animationDuration={1100}>
          {data.map((d, i) => (
            <Cell key={d.name} fill={i + 1 === current ? "#f2b45c" : "#e8c77a"} fillOpacity={i + 1 === current ? 1 : 0.8} />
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
        <CartesianGrid stroke="rgba(233,230,244,0.05)" vertical={false} />
        <XAxis dataKey="label" {...AXIS} interval="preserveStartEnd" minTickGap={18} />
        <YAxis {...AXIS} allowDecimals={false} />
        <Tooltip {...TIP} formatter={(v) => [`${v} pages`, "that week"]} labelFormatter={(l) => `week of ${l}`} />
        <Bar dataKey="pages" barSize={16} radius={[4, 4, 0, 0]} animationDuration={1100}>
          {data.map((d, i) => (
            <Cell key={d.label} fill={i === data.length - 1 ? "#f2b45c" : "#b9a6ff"} fillOpacity={i === data.length - 1 ? 1 : 0.75} />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
