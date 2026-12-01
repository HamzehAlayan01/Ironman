"use client";
import { createBrowserClient } from "@supabase/ssr";
import { supabaseKey, supabaseUrl } from "./env";

let client: ReturnType<typeof createBrowserClient> | null = null;

/** Browser client — only used for uploading photos straight to Storage (RLS keeps it to your folder). */
export function browserClient() {
  const url = supabaseUrl();
  const key = supabaseKey();
  if (!url || !key) return null;
  if (!client) client = createBrowserClient(url, key);
  return client;
}
