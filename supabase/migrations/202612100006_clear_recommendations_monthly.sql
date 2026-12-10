-- Requires Supabase's pg_cron extension. The scheduled job runs at 00:00 UTC
-- on the first day of each month and permanently deletes all recommendations.
create extension if not exists pg_cron;

-- Keep migration re-runs idempotent by replacing the named job.
select cron.unschedule(jobid)
from cron.job
where jobname = 'clear-recommendations-monthly';

select cron.schedule(
  'clear-recommendations-monthly',
  '0 0 1 * *',
  'delete from public.recommendations;'
);
