import "server-only";
import { cache } from "react";
import { createClient, supabaseConfigured } from "./supabase/server";

export const BUCKET = "r42k";
export const POSES = ["front", "side", "back"] as const;
export const BOARDS = [
  { id: "physique", label: "physique", hint: "the body at the end of this" },
  { id: "runner", label: "runner", hint: "how you want to look at km 35" },
  { id: "ironman", label: "ironman", hint: "the far horizon" },
  { id: "diet", label: "diet", hint: "what on-plan looks like" },
  { id: "mind", label: "mind", hint: "lines, places, moods" },
] as const;

export type Photo = {
  id: string;
  kind: "checkin" | "vision";
  date: string;
  pose: string | null;
  board: string | null;
  caption: string | null;
  url: string;
};

/** All photos with short-lived signed URLs. Loaded only on pages that show photos. */
export const getPhotos = cache(async (): Promise<Photo[]> => {
  if (!supabaseConfigured()) return [];
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("photos")
    .select("id,kind,date,pose,board,caption,path")
    .order("date", { ascending: true })
    .order("created_at", { ascending: true });
  if (error || !data?.length) return [];
  const { data: signed } = await supabase.storage.from(BUCKET).createSignedUrls(
    data.map((p) => p.path),
    60 * 60 * 6,
  );
  const urlFor = new Map((signed ?? []).map((x) => [x.path, x.signedUrl]));
  return data
    .map((p) => ({
      id: String(p.id),
      kind: p.kind as Photo["kind"],
      date: String(p.date),
      pose: p.pose ?? null,
      board: p.board ?? null,
      caption: p.caption ?? null,
      url: urlFor.get(p.path) ?? "",
    }))
    .filter((p) => p.url);
});
