import "server-only";
import { cookies } from "next/headers";

/** How many times he tapped "another" on today's quote (a cookie on this phone, reset each day). */
export async function quoteSkip(today: string): Promise<number> {
  const v = (await cookies()).get("r42k-qskip")?.value ?? "";
  const [d, n] = v.split(":");
  return d === today ? Math.max(0, Math.min(500, Number(n) || 0)) : 0;
}
