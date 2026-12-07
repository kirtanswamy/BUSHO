-- Optional facility-configured threshold for ranking dated observations.
-- This is a watch reference only; it is not an inventory balance or an official register value.
begin;
alter table public.inventory_items add column if not exists watch_threshold numeric;
alter table public.inventory_items drop constraint if exists inventory_items_watch_threshold_nonnegative;
alter table public.inventory_items add constraint inventory_items_watch_threshold_nonnegative check (watch_threshold is null or watch_threshold >= 0);
comment on column public.inventory_items.watch_threshold is
  'Optional facility-configured signal threshold. Used only to rank dated physical observations; never represents an official stock balance or replaces paper registers/DPDMIS-AAM.';
commit;
