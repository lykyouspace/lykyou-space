alter table public.member_space_showcase
  add column if not exists show_collection boolean not null default true,
  add column if not exists show_collectibles boolean not null default true,
  add column if not exists collection_items text[] not null default '{}'::text[],
  add column if not exists owned_collectible_items text[] not null default '{}'::text[];
