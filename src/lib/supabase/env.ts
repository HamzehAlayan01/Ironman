/**
 * Supabase URL as the client expects it: "https://<ref>.supabase.co".
 * Tolerates the common copy-paste mistakes (trailing slash, "/rest/v1", quotes, spaces).
 */
export function supabaseUrl(): string | undefined {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!raw) return undefined;
  let u = raw.trim().replace(/^["']|["']$/g, "");
  if (!/^https?:\/\//.test(u)) u = `https://${u}`;
  return u.replace(/\/(rest|auth)\/v1\/?.*$/, "").replace(/\/+$/, "");
}

export function supabaseKey(): string | undefined {
  const raw = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return raw ? raw.trim().replace(/^["']|["']$/g, "") : undefined;
}
