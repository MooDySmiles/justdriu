-- command_menu: il menù del locale di una comanda con i suoi piatti del giorno,
-- come menu(food_provider_id, command_id) ma a partire dalla sola comanda: la
-- pagina lo legge insieme alla comanda, senza aspettarla per sapere il locale
create function public.command_menu (command_id bigint)
returns table (
  "dish_id" bigint,
  "name" text,
  "description" text,
  "type_id" bigint,
  "type" text,
  "price" float,
  "daily" boolean
)
language sql
stable
set search_path = ''
as $$
  select m.dish_id, m.name, m.description, m.type_id, m.type, m.price, m.daily
  from public.command c
  cross join lateral public.menu(c.food_provider_id, c.id) m
  where c.id = $1
$$;
