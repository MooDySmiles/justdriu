-- Il messaggio del menù del giorno che l'organizzatore incolla nell'import: i
-- colleghi della comanda lo leggono mentre scelgono. Lo scrive solo import_menu
-- (o l'organizzatore, l'unico che può modificare la comanda): per gli altri è in
-- sola lettura.
alter table public.command
  add column menu_message text,
  add column menu_message_at timestamptz,
  add constraint command_menu_message_length check (char_length(menu_message) <= 20000);

comment on column public.command.menu_message is
  'Messaggio del menù del giorno mandato dal locale, come incollato dall''organizzatore';
comment on column public.command.menu_message_at is
  'Quando l''organizzatore ha incollato menu_message';

-- import_menu salva anche il messaggio da cui sono state lette le righe; con il
-- messaggio p_items può essere vuoto (nessun piatto da cambiare, solo il messaggio)
drop function public.import_menu (bigint, jsonb);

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
-- p_message: il messaggio, che i colleghi della comanda leggono mentre scelgono
create function public.import_menu (
  p_command_id bigint,
  p_items jsonb,
  p_message text default null
)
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

  if nullif(trim(p_message), '') is not null then
    update public.command c
    set menu_message = trim(p_message), menu_message_at = now()
    where c.id = p_command_id;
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

revoke execute on function public.import_menu (bigint, jsonb, text) from public, anon;
grant execute on function public.import_menu (bigint, jsonb, text) to authenticated;
