-- Nudges: call the app every 15 minutes. Run once in Supabase → SQL editor, after replacing the two values.
-- (Database → Extensions: pg_cron and pg_net must be on — the first two lines turn them on.)
create extension if not exists pg_cron;
create extension if not exists pg_net;

select cron.unschedule('r42k-nudges') where exists (select 1 from cron.job where jobname = 'r42k-nudges');
select cron.schedule(
  'r42k-nudges',
  '*/15 * * * *',
  $$
  select net.http_get(
    url := 'https://YOUR-APP.vercel.app/api/push/tick',
    headers := jsonb_build_object('x-push-secret', 'YOUR-PUSH-SECRET'),
    timeout_milliseconds := 20000
  );
  $$
);

-- check it ran:  select * from cron.job_run_details order by start_time desc limit 5;
-- see replies:   select status_code, content from net._http_response order by created desc limit 5;
-- stop it:       select cron.unschedule('r42k-nudges');
