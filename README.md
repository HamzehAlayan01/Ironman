# Road to 42K

Personal tracker for the cut + lifting + marathon block (1 Dec 2026 → marathon Fri 2 Apr 2027, then the summer cut).
Next.js 15 (App Router, TypeScript) · Supabase (Postgres + auth) · Recharts · Tailwind 4 · installable PWA · Telegram reminders via Vercel Cron.

## What it does

- **Today** — the day's plan (lift / run / macros, Ramadan notes), Move · Fuel · Train rings, a 30-second log that autosaves
  (habits, weight, steps, protein, kcal, net carbs, sleep, run km + time → pace, energy, notes), and the XP you earned.
- **Progress** — weight vs target path (7-day avg coloured ahead/behind), GitHub-style habit heatmap, weekly km planned vs
  actual, XP curve with reward lines, strength e1RM chart, marathon time prediction (Riegel), weekly table.
- **Rewards** — level + XP, streak with weekly freeze ("never miss twice"), rewards that need XP **and** a real milestone
  (shoes → race kit → Hamilton Jazzmaster → cello), 18 badges, and the penalty jar.
- **Plan** — every week Sat → Fri with each day's session, colour-dotted by how the day went.
- **More** — strength top sets, check-ins (waist / body fat), settings, Telegram.

All scoring lives in `src/lib/game.ts` and is derived from the logs, so changing a rule re-scores the whole history.
The plan itself is generated in `src/lib/plan.ts` (it matches the "Road to 42K Tracker" sheet; `npm test` checks the km).

### Scoring

| | XP |
|---|---|
| Habits (9): steps 10 · protein 15 · diet on target 15 · window/fast 10 · sleep 10 · ACV/creatine/magnesium/electrolytes 5 each | up to 80 |
| Weigh-in | 5 |
| Planned lift done (bonus lift 10) | 25 |
| Run done (≥ 80% of plan) · long run "boss" · peak 30 km+ · half · marathon | 20 · 60 · 150 · 200 · 500 |
| Perfect 9/9 day | 20 |
| Streak bonus (per green day, capped) | +1 … +30 |

Green day = 7+/9. One non-green day per week is covered by a freeze; a second in a row breaks the streak.
Penalty jar (editable in settings): missed long run 5 JD · no meal prep in a week 3 JD · missing twice in a row 2 JD.

## Setup (≈15 min)

1. **Supabase** — create a free project at supabase.com.
   - SQL Editor → paste `supabase/schema.sql` → Run.
   - Authentication → Sign In / Providers → Email: turn **Confirm email** off (or confirm the email it sends you).
   - Project Settings → API: copy the URL, the anon/publishable key and the service_role/secret key.
2. **Vercel** — vercel.com → Add New → Project → import `HamzehAlayan01/Ironman` → add the env vars from `.env.example` → Deploy.
3. Open the site, **Create account**, start logging. After your account exists you can disable new sign-ups in Supabase
   (Authentication → Sign In / Providers → "Allow new users to sign up" off).
4. **Install on Android** — Chrome → ⋮ → Add to Home screen → Install.

### Telegram (optional)

1. Message @BotFather → `/newbot` → copy the token into `TELEGRAM_BOT_TOKEN` on Vercel.
2. Set `CRON_SECRET` on Vercel to any long random string (Vercel sends it to the cron routes automatically).
3. Press Start on your bot, get your id from @userinfobot, paste it in the app under More → Settings.
4. Redeploy. You get a nudge at 9 PM Amman time if the day isn't 9/9 (with tomorrow's plan) and a weekly report every
   Saturday 7 AM. Schedules are in `vercel.json` (UTC).

## Local dev

```bash
npm install
cp .env.example .env.local   # fill in, or leave Supabase empty for demo mode
npm run dev
```

Without Supabase env vars the app runs in **demo mode** on generated data (nothing saved).
`DEMO_TODAY=2027-02-20 npm run dev` pretends it's a later date.

`npm test` — plan/scoring tests · `npm run typecheck`

## Ideas for later

- Strava sync for runs (OAuth + webhook → `daily_logs.run_km/run_seconds`)
- Progress photos (Supabase Storage) with a monthly before/after slider
- Iftar/suhoor times in Ramadan mode (Aladhan API)
