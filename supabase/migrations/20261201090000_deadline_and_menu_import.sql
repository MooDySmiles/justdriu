-- Scadenza delle scelte, piatti del giorno e aggiornamento del menù
-- dal messaggio che il locale manda ogni giorno.

-- Una comanda accetta ordini finché è aperta e non è passata la scadenza:
-- end_hour del giorno di consegna, in ora italiana come la mostra l'app.
-- end_hour viene salvato senza fuso, quindi si usa solo l'ora.
create or replace function public.command_accepts_orders (p_command_id bigint)
returns boolean
language sql
stable
set search_path = ''
as $$
  select exists (
    select 1
    from public.command c
    where c.id = p_command_id
      and c.status = 'open'
      and (
        c.delivery_datetime is null
        or c.end_hour is null
        or now() <= (
          (c.delivery_datetime at time zone 'Europe/Rome')::date + c.end_hour::time
        ) at time zone 'Europe/Rome'
      )
  )
$$;

drop policy "Users can add their orders to open commands" on public."order";
drop policy "Users can update their orders on open commands" on public."order";
drop policy "Users can delete their orders on open commands" on public."order";
drop policy "Users can change dishes of their orders on open commands" on public.order_dish;

create policy "Users can add their orders while the command accepts orders" on public."order"
  for insert to authenticated
  with check (
    (select auth.uid()) = profile_id
    and public.command_accepts_orders(command_id)
  );

create policy "Users can update their orders while the command accepts orders" on public."order"
  for update to authenticated
  using (
    (select auth.uid()) = profile_id
    and public.command_accepts_orders(command_id)
  )
  with check (
    (select auth.uid()) = profile_id
    and public.command_accepts_orders(command_id)
  );

create policy "Users can delete their orders while the command accepts orders" on public."order"
  for delete to authenticated
  using (
    (select auth.uid()) = profile_id
    and public.command_accepts_orders(command_id)
  );

create policy "Users can change dishes of their orders while the command accepts orders" on public.order_dish
  for all to authenticated
  using (
    exists (
      select 1
      from public."order" o
      where o.id = order_id
        and o.profile_id = (select auth.uid())
        and public.command_accepts_orders(o.command_id)
    )
  )
  with check (
    exists (
      select 1
      from public."order" o
      where o.id = order_id
        and o.profile_id = (select auth.uid())
        and public.command_accepts_orders(o.command_id)
    )
  );

-- Piatti del giorno: nel menù solo nella data indicata
alter table public.food_provider_dish
  add column available_on date;

comment on column public.food_provider_dish.available_on is
  'Piatto del giorno, nel menù solo in questa data. Null: sempre nel menù';

-- menu: con on_date restituisce i piatti fissi più quelli del giorno indicato,
-- senza on_date tutti (serve per i nomi dei piatti degli ordini passati)
drop function public.menu (bigint);

create function public.menu (food_provider_id bigint, on_date date default null)
returns table (
  "dish_id" bigint,
  "name" text,
  "description" text,
  "type_id" bigint,
  "type" text,
  "price" float,
  "available_on" date
)
as $$
SELECT d.id, d.name, d.description, d.type, t.type, f.price, f.available_on
FROM
  dish as d
  INNER JOIN dish_type AS t ON d.type = t.id
  INNER JOIN food_provider_dish AS f ON f.dish_id = d.id
WHERE f.food_provider_id = $1
  AND ($2 IS NULL OR f.available_on IS NULL OR f.available_on = $2)
$$ language sql stable;

-- save_order: rispetta la scadenza e accetta solo i piatti disponibili il giorno della consegna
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
  v_delivery_date date;
  v_order_id bigint;
  v_guest_name text := nullif(trim(p_guest_name), '');
begin
  if v_user is null then
    raise exception 'Utente non autenticato';
  end if;

  select c.food_provider_id, (c.delivery_datetime at time zone 'Europe/Rome')::date
  into v_provider_id, v_delivery_date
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
      or not exists (
        select 1
        from public.food_provider_dish f
        where f.dish_id = d.dish_id
          and f.food_provider_id = v_provider_id
          and (f.available_on is null or f.available_on = v_delivery_date)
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

-- Aggiorna il menù del locale di una comanda con i piatti ricavati dal messaggio del giorno.
-- p_items: [{ "dish_id": 12, "price": 9.5 }]  aggiorna il prezzo di un piatto del menù
--          [{ "dish_id": null, "name": "Cassone alle rosole", "description": null, "price": 5 }]
--          aggiunge un piatto del giorno, nel menù solo nel giorno di consegna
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
  v_delivery_date date;
  v_type_id bigint;
  v_dish_id bigint;
  v_item record;
  v_count integer := 0;
begin
  select c.food_provider_id, (c.delivery_datetime at time zone 'Europe/Rome')::date
  into v_provider_id, v_delivery_date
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
        raise exception 'Il piatto % non è nel menù di questo locale', v_item.dish_id;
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

      insert into public.food_provider_dish (dish_id, food_provider_id, price, available_on)
      values (v_dish_id, v_provider_id, v_item.price, v_delivery_date);
    end if;

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

revoke execute on function public.import_menu (bigint, jsonb) from public, anon;
grant execute on function public.import_menu (bigint, jsonb) to authenticated;
