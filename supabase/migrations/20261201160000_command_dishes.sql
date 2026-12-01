-- Piatti del giorno della comanda: non entrano più nel menù del locale
-- (food_provider_dish), ma nella comanda per cui il locale li propone, al prezzo
-- di quel giorno. Il piatto resta lo stesso da una comanda all'altra: quando il
-- locale lo ripropone, l'import del menù lo riconosce e lo aggiunge alla nuova
-- comanda invece di crearne una copia.

create table public.command_dish (
  command_id bigint not null references public.command (id) on delete cascade,
  dish_id bigint not null references public.dish (id),
  price double precision not null check (price > 0 and price < 1000),
  primary key (command_id, dish_id)
);

comment on table public.command_dish is
  'Piatti del giorno di una comanda, al prezzo di quel giorno. Il menù del locale è in food_provider_dish';

create index command_dish_dish_id_idx on public.command_dish (dish_id);

-- in scrittura solo da import_menu, che controlla chi è l'organizzatore
alter table public.command_dish enable row level security;

create policy "Authenticated users can read the dishes of the day of commands" on public.command_dish
  for select to authenticated using (true);

-- Le copie dello stesso piatto del giorno create da import ripetuti (stesso
-- locale, stesso giorno, stesso nome) e mai ordinate: resta la prima
with copies as (
  delete from public.food_provider_dish f
  using public.food_provider_dish k, public.dish d, public.dish dk
  where f.available_on is not null
    and k.available_on = f.available_on
    and k.food_provider_id = f.food_provider_id
    and k.dish_id < f.dish_id
    and d.id = f.dish_id
    and dk.id = k.dish_id
    and lower(trim(d.name)) = lower(trim(dk.name))
    and not exists (select 1 from public.order_dish od where od.dish_id = f.dish_id)
  returning f.dish_id
)
delete from public.dish d
using copies c
where d.id = c.dish_id;

-- I piatti del giorno passano alle comande dello stesso locale con quella data
-- di consegna e a quelle che li hanno ordinati
insert into public.command_dish (command_id, dish_id, price)
select c.id, f.dish_id, f.price
from public.food_provider_dish f
join public.command c
  on c.food_provider_id = f.food_provider_id
  and (c.delivery_datetime at time zone 'Europe/Rome')::date = f.available_on
where f.available_on is not null
union
select o.command_id, f.dish_id, f.price
from public.order_dish od
join public."order" o on o.id = od.order_id
join public.command c on c.id = o.command_id
join public.food_provider_dish f
  on f.dish_id = od.dish_id
  and f.food_provider_id = c.food_provider_id
where f.available_on is not null
on conflict do nothing;

delete from public.food_provider_dish f where f.available_on is not null;

-- i piatti del giorno rimasti senza comanda e mai ordinati
delete from public.dish d
where d.type = (select t.id from public.dish_type t where t.type = 'Piatti del giorno')
  and not exists (select 1 from public.food_provider_dish f where f.dish_id = d.id)
  and not exists (select 1 from public.command_dish cd where cd.dish_id = d.id)
  and not exists (select 1 from public.order_dish od where od.dish_id = d.id);

drop function public.menu (bigint, date);

alter table public.food_provider_dish drop column available_on;

-- menu: il menù del locale; con command_id anche i piatti del giorno di quella
-- comanda (daily), al prezzo di quel giorno
create function public.menu (food_provider_id bigint, command_id bigint default null)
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
  select d.id, d.name, d.description, d.type, t.type, f.price, false
  from public.dish d
  join public.dish_type t on t.id = d.type
  join public.food_provider_dish f on f.dish_id = d.id
  where f.food_provider_id = $1
  union all
  select d.id, d.name, d.description, d.type, t.type, cd.price, true
  from public.command_dish cd
  join public.command c on c.id = cd.command_id
  join public.dish d on d.id = cd.dish_id
  join public.dish_type t on t.id = d.type
  where cd.command_id = $2
    and c.food_provider_id = $1
$$;

-- day_dishes: i piatti del giorno già proposti dal locale in una comanda, uno per
-- nome, con il prezzo e il giorno dell'ultima volta. L'import del menù li
-- riconosce nel messaggio e li aggiunge alla comanda.
create function public.day_dishes (food_provider_id bigint)
returns table (
  "dish_id" bigint,
  "name" text,
  "description" text,
  "price" float,
  "last_on" date
)
language sql
stable
set search_path = ''
as $$
  select distinct on (lower(trim(d.name)))
    d.id,
    d.name,
    d.description,
    cd.price,
    (c.delivery_datetime at time zone 'Europe/Rome')::date
  from public.command_dish cd
  join public.command c on c.id = cd.command_id
  join public.dish d on d.id = cd.dish_id
  where c.food_provider_id = $1
  order by lower(trim(d.name)), c.delivery_datetime desc nulls last, d.id desc
$$;

-- save_order: accetta i piatti del menù del locale e i piatti del giorno della comanda
create or replace function public.save_order (
  p_command_id bigint,
  p_dishes jsonb,
  p_confirmed boolean default false,
  p_order_id bigint default null,
  p_guest_name text default null
)
returns bigint
language plpgsql
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_provider_id integer;
  v_order_id bigint;
  v_guest_name text := nullif(trim(p_guest_name), '');
begin
  if v_user is null then
    raise exception 'Utente non autenticato';
  end if;

  select c.food_provider_id
  into v_provider_id
  from public.command c
  where c.id = p_command_id;

  if not found then
    raise exception 'La comanda non esiste';
  end if;

  if not public.command_accepts_orders(p_command_id) then
    raise exception 'La comanda è già stata inviata o le scelte sono chiuse';
  end if;

  if jsonb_typeof(p_dishes) <> 'array' then
    raise exception 'Elenco piatti non valido';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_dishes) as d (dish_id bigint, quantity integer, note text)
    where d.quantity is null
      or d.quantity < 1
      or d.quantity > 99
      or not (
        exists (
          select 1
          from public.food_provider_dish f
          where f.dish_id = d.dish_id
            and f.food_provider_id = v_provider_id
        )
        or exists (
          select 1
          from public.command_dish cd
          where cd.dish_id = d.dish_id
            and cd.command_id = p_command_id
        )
      )
  ) then
    raise exception 'Uno o più piatti non sono nel menù di questo locale';
  end if;

  if p_order_id is not null then
    select o.id into v_order_id
    from public."order" o
    where o.id = p_order_id
      and o.command_id = p_command_id
      and o.profile_id = v_user;

    if not found then
      raise exception 'Ordine non trovato';
    end if;
  elsif v_guest_name is not null then
    insert into public."order" (profile_id, command_id, guest_name, updated_at)
    values (v_user, p_command_id, v_guest_name, now())
    returning id into v_order_id;
  else
    select o.id into v_order_id
    from public."order" o
    where o.command_id = p_command_id
      and o.profile_id = v_user
      and o.guest_name is null;

    if not found then
      insert into public."order" (profile_id, command_id, updated_at)
      values (v_user, p_command_id, now())
      returning id into v_order_id;
    end if;
  end if;

  if jsonb_array_length(p_dishes) = 0 then
    delete from public."order" o where o.id = v_order_id;
    return null;
  end if;

  delete from public.order_dish od where od.order_id = v_order_id;

  insert into public.order_dish (order_id, dish_id, quantity, note)
  select v_order_id, d.dish_id, sum(d.quantity), nullif(trim(max(d.note)), '')
  from jsonb_to_recordset(p_dishes) as d (dish_id bigint, quantity integer, note text)
  group by d.dish_id;

  update public."order" o
  set confirmed = p_confirmed, updated_at = now()
  where o.id = v_order_id;

  return v_order_id;
end;
$$;

-- Applica alla comanda i piatti ricavati dal messaggio del giorno del locale.
-- p_items: [{ "dish_id": 12, "price": 9.5 }]
--            piatto del menù del locale: ne aggiorna il prezzo, anche per le prossime comande;
--            piatto del giorno già proposto in una comanda del locale: lo aggiunge a
--            questa comanda (o ne aggiorna il prezzo), al prezzo indicato
--          [{ "dish_id": null, "name": "Cassone alle rosole", "description": null, "price": 5 }]
--            crea un piatto del giorno e lo aggiunge alla comanda
-- Le tabelle del menù sono in sola lettura per gli utenti: la funzione gira con i
-- permessi del proprietario e consente l'operazione solo all'organizzatore della
-- comanda, finché è aperta.
create or replace function public.import_menu (p_command_id bigint, p_items jsonb)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_provider_id integer;
  v_type_id bigint;
  v_dish_id bigint;
  v_item record;
  v_count integer := 0;
begin
  select c.food_provider_id
  into v_provider_id
  from public.command c
  where c.id = p_command_id
    and c.organizer = auth.uid()
    and c.status = 'open';

  if not found then
    raise exception 'Solo chi ha aperto la comanda può aggiornare il menù, finché è aperta';
  end if;

  if jsonb_typeof(p_items) <> 'array' then
    raise exception 'Elenco piatti non valido';
  end if;

  for v_item in
    select *
    from jsonb_to_recordset(p_items) as i (dish_id bigint, name text, description text, price numeric)
  loop
    if v_item.price is null or v_item.price <= 0 or v_item.price >= 1000 then
      raise exception 'Prezzo non valido per %', coalesce(v_item.name, v_item.dish_id::text);
    end if;

    if v_item.dish_id is not null then
      update public.food_provider_dish f
      set price = v_item.price
      where f.dish_id = v_item.dish_id
        and f.food_provider_id = v_provider_id;

      if not found then
        if not exists (
          select 1
          from public.command_dish cd
          join public.command c on c.id = cd.command_id
          where cd.dish_id = v_item.dish_id
            and c.food_provider_id = v_provider_id
        ) then
          raise exception 'Il piatto % non è tra i piatti di questo locale', v_item.dish_id;
        end if;

        insert into public.command_dish (command_id, dish_id, price)
        values (p_command_id, v_item.dish_id, v_item.price)
        on conflict (command_id, dish_id) do update set price = excluded.price;
      end if;
    else
      if coalesce(length(trim(v_item.name)), 0) not between 1 and 120 then
        raise exception 'Nome del piatto non valido';
      end if;

      if v_type_id is null then
        insert into public.dish_type (type) values ('Piatti del giorno')
        on conflict (type) do nothing;

        select t.id into v_type_id
        from public.dish_type t
        where t.type = 'Piatti del giorno';
      end if;

      insert into public.dish (type, name, description)
      values (v_type_id, trim(v_item.name), nullif(trim(v_item.description), ''))
      returning id into v_dish_id;

      insert into public.command_dish (command_id, dish_id, price)
      values (p_command_id, v_dish_id, v_item.price);
    end if;

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;
