-- Flusso completo della comanda: scelta dei piatti per persona, riepilogo,
-- messaggio per il locale e chiusura da parte dell'organizzatore.

create type public.command_status as enum ('open', 'sent');
create type public.payment_method as enum ('satispay', 'card', 'cash');

alter table public.command
  add column status public.command_status not null default 'open',
  add column sent_at timestamp with time zone,
  add column payment_method public.payment_method not null default 'satispay',
  add column contact_phone text;

-- command_by_participant elencava a mano le colonne di command e con quelle nuove
-- andrebbe in errore: con setof segue la tabella
drop function public.command_by_participant (uuid);

create function public.command_by_participant (participants_id uuid)
returns setof public.command
as $$
SELECT c.*
FROM
  command AS c
  INNER JOIN "order" AS o ON c.id = o.command_id
WHERE o.profile_id = $1
GROUP BY c.id
$$ language sql stable RETURNS NULL ON NULL INPUT;

-- telefono proposto quando l'utente apre una nuova comanda
alter table public.profile
  add column phone text;

-- guest_name valorizzato = ordine fatto da profile_id per un collega senza accesso
alter table public."order"
  add column guest_name text,
  add column confirmed boolean not null default false;

alter table public.order_dish
  add column note text;

-- unisce eventuali ordini doppi della stessa persona sulla stessa comanda
-- nel più vecchio, sommando le quantità, prima di renderli univoci
create temporary table order_duplicate as
select o.id, d.keep_id
from public."order" o
  inner join (
    select command_id, profile_id, min(id) as keep_id
    from public."order"
    group by command_id, profile_id
    having count(*) > 1
  ) d on d.command_id = o.command_id and d.profile_id = o.profile_id
where o.id <> d.keep_id;

insert into public.order_dish (order_id, dish_id, quantity)
select d.keep_id, od.dish_id, sum(od.quantity)
from public.order_dish od
  inner join order_duplicate d on d.id = od.order_id
group by d.keep_id, od.dish_id
on conflict (order_id, dish_id)
  do update set quantity = public.order_dish.quantity + excluded.quantity;

delete from public.order_dish where order_id in (select id from order_duplicate);
delete from public."order" where id in (select id from order_duplicate);
drop table order_duplicate;

-- un solo ordine personale per utente e comanda (gli ordini per ospiti sono esclusi)
create unique index order_command_profile_key
  on public."order" (command_id, profile_id)
  where guest_name is null;

-- eliminando una comanda si eliminano anche ordini e piatti scelti
alter table public."order"
  drop constraint order_command_id_fkey,
  add constraint order_command_id_fkey
    foreign key (command_id) references public.command (id) on delete cascade;

alter table public.order_dish
  drop constraint order_dish_order_id_fkey,
  add constraint order_dish_order_id_fkey
    foreign key (order_id) references public."order" (id) on delete cascade;

-- Row Level Security
alter table public.command enable row level security;
alter table public."order" enable row level security;
alter table public.order_dish enable row level security;
alter table public.dish enable row level security;
alter table public.dish_type enable row level security;
alter table public.food_provider enable row level security;
alter table public.food_provider_dish enable row level security;

create policy "Authenticated users can read food providers" on public.food_provider
  for select to authenticated using (true);

create policy "Authenticated users can read dish types" on public.dish_type
  for select to authenticated using (true);

create policy "Authenticated users can read dishes" on public.dish
  for select to authenticated using (true);

create policy "Authenticated users can read menus" on public.food_provider_dish
  for select to authenticated using (true);

create policy "Authenticated users can read commands" on public.command
  for select to authenticated using (true);

create policy "Users can create commands they organize" on public.command
  for insert to authenticated
  with check ((select auth.uid()) = organizer);

create policy "Organizers can update their commands" on public.command
  for update to authenticated
  using ((select auth.uid()) = organizer)
  with check ((select auth.uid()) = organizer);

create policy "Organizers can delete their commands" on public.command
  for delete to authenticated
  using ((select auth.uid()) = organizer);

create policy "Authenticated users can read orders" on public."order"
  for select to authenticated using (true);

create policy "Users can add their orders to open commands" on public."order"
  for insert to authenticated
  with check (
    (select auth.uid()) = profile_id
    and exists (select 1 from public.command c where c.id = command_id and c.status = 'open')
  );

create policy "Users can update their orders on open commands" on public."order"
  for update to authenticated
  using (
    (select auth.uid()) = profile_id
    and exists (select 1 from public.command c where c.id = command_id and c.status = 'open')
  )
  with check (
    (select auth.uid()) = profile_id
    and exists (select 1 from public.command c where c.id = command_id and c.status = 'open')
  );

create policy "Users can delete their orders on open commands" on public."order"
  for delete to authenticated
  using (
    (select auth.uid()) = profile_id
    and exists (select 1 from public.command c where c.id = command_id and c.status = 'open')
  );

create policy "Authenticated users can read ordered dishes" on public.order_dish
  for select to authenticated using (true);

create policy "Users can change dishes of their orders on open commands" on public.order_dish
  for all to authenticated
  using (
    exists (
      select 1
      from public."order" o
        inner join public.command c on c.id = o.command_id
      where o.id = order_id
        and o.profile_id = (select auth.uid())
        and c.status = 'open'
    )
  )
  with check (
    exists (
      select 1
      from public."order" o
        inner join public.command c on c.id = o.command_id
      where o.id = order_id
        and o.profile_id = (select auth.uid())
        and c.status = 'open'
    )
  );

-- Salva in un'unica transazione l'ordine dell'utente (o di un suo ospite) per una comanda.
-- p_dishes: [{ "dish_id": 1, "quantity": 2, "note": "senza rucola" }]
-- Senza piatti l'ordine viene eliminato e la funzione ritorna null.
-- Gira con i permessi dell'utente, quindi le policy RLS restano valide.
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

  select c.food_provider_id into v_provider_id
  from public.command c
  where c.id = p_command_id and c.status = 'open';

  if not found then
    raise exception 'La comanda non esiste o è già stata inviata';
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
        where f.dish_id = d.dish_id and f.food_provider_id = v_provider_id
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

-- aggiornamento in tempo reale del riepilogo
alter publication supabase_realtime add table public.command, public."order";
