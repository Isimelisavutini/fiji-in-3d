-- Issue #35: the Allow / Don't allow answer, kept apart from whether live location is on right now. (Applied 2026-12-06.)
alter table public.players
  add column if not exists location_choice text check (location_choice in ('allowed','declined')),
  add column if not exists location_choice_at timestamptz;
comment on column public.players.location_choice is 'What the player chose on the Allow / Don''t allow card after sign-in. null = never asked.';
comment on column public.players.live_location is 'Whether live location is on right now (only ever true after location_choice = allowed).';
