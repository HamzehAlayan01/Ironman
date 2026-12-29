"use client";

import dynamic from "next/dynamic";

// The charts load after the page (Recharts is heavy); a quiet box holds their place.
const box = () => <div className="h-[180px] animate-pulse rounded-xl bg-snow/[0.03]" />;
export const BooksByMonth = dynamic(() => import("./ReadCharts").then((m) => m.BooksByMonth), { ssr: false, loading: box });
export const PagesByWeek = dynamic(() => import("./ReadCharts").then((m) => m.PagesByWeek), { ssr: false, loading: box });
