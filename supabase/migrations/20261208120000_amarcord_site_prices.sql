-- Menù della Piadineria Amarcord allineato al listino online del locale
-- (https://www.amarcordpiadineriasantarcangelo.it/menu/, 8 dicembre 2026):
-- i prezzi che se ne discostavano e i piatti che mancavano.
-- I piatti del giorno delle comande (command_dish) restano al prezzo di quel giorno.
do $$
declare
  v_provider_id bigint;
begin
  select id into v_provider_id
  from public.food_provider
  where name = 'Piadineria Amarcord';

  if v_provider_id is null then
    raise notice 'Piadineria Amarcord non presente, nessuna modifica';
    return;
  end if;

  update public.food_provider_dish f
  set price = m.price
  from public.dish d
    inner join (
      values
        ('Piadina squacquerone e rucola', 7.00),
        ('Piadina crudo di Parma 24 mesi', 7.00),
        ('Piadina crudo, squacquerone e rucola', 7.50),
        ('Piadina crudo e formaggio a scelta', 7.50),
        ('Piadina crudo e gratè', 8.00),
        ('Piadina cotto Rovagnati', 7.00),
        ('Piadina cotto e fontina', 7.50),
        ('Piadina tomino fuso e speck', 7.50),
        ('Piadina bresaola, rucola e grana', 7.50),
        ('Piadina verdure gratinate', 7.50),
        ('Piadina salsiccia', 7.50),
        ('Piadina salsiccia e cipolla caramellata', 8.50),
        ('Piadina porchetta', 7.50),
        ('Piadina Romanza', 8.00),
        ('Piadina Mora Rossa', 7.50),
        ('Piadina Gigia', 7.50),
        ('Piadina Santorini', 7.50),
        ('Piadina salmone, robiola ed erba cipollina', 8.00),
        ('Piada a strati salsiccia e cipolla', 5.00),
        ('Piada a strati tonno, uova sode, insalata e pomodoro', 5.00),
        ('Piada a strati crudo e verdure gratinate', 5.00),
        ('Piada a strati crudo, squacquerone, rucola e pomodorini', 5.00),
        ('Piada a strati porchetta e gratè', 5.00),
        ('Piada a strati salsiccia e gratè', 5.00),
        ('Rotolo cotto, fontina e insalata', 4.50),
        ('Rotolo tonno, insalata, pomodoro e maionese', 4.50),
        ('Rotolo squacquerone, rucola e pendolini', 4.50),
        ('Rotolo bresaola, mozzarella, rucola e grana', 4.50),
        ('Rotolo crudo, squacquerone e rucola', 4.50),
        ('Rotolo wurstel, insalata, maionese e ketchup', 4.50),
        ('Rotolo speck, mozzarella e rucola', 4.50),
        ('Rotolo porchetta e insalata', 4.50),
        ('Cassone erbe', 4.00),
        ('Cassone erbe e patate', 5.00),
        ('Cassone erbe e mozzarella', 5.00),
        ('Cassone erbe e salsiccia', 5.00),
        ('Cassone patate e mozzarella', 5.00),
        ('Cassone patate e salsiccia', 5.00),
        ('Cassone patate, salsiccia e mozzarella', 5.00),
        ('Cassone patate, speck e mozzarella', 5.00),
        ('Cassone patate, cotto e mozzarella', 5.00),
        ('Cassone patate e zucca', 5.50),
        ('Cassone mozzarella e pomodoro', 4.00),
        ('Cassone mozzarella e cotto', 5.00),
        ('Cassone mozzarella, pomodoro e cotto', 5.00),
        ('Cassone mozzarella, pomodoro e wurstel', 5.00),
        ('Cassone mozzarella, pomodoro e salame piccante', 5.00),
        ('Cassone mozzarella, pomodoro e salsiccia', 5.00),
        ('Cassone mozzarella, salsiccia e funghi', 5.00),
        ('Cassone Napoli', 5.00),
        ('Cassone 4 formaggi', 5.00),
        ('Cassone 4 formaggi e patate', 5.50),
        ('Cassone Divino', 5.50),
        ('Cassone Tirol', 5.50),
        ('Cassone Pensiero', 5.50),
        ('Cassone Delizioso', 5.50),
        ('Cassone Boscaiolo', 5.50),
        ('Cassone Capriccioso', 5.50),
        ('Cassone Capriccio bianco', 5.50),
        ('Cassone Parmigiano', 5.50),
        ('Cassone Biancaneve', 5.50),
        ('Cassone Vegetariano', 5.50),
        ('Cassone Gonzales', 5.50),
        ('Cassone salsiccia e cipolla', 7.00),
        ('Cassone mozzarella e verdure gratinate', 5.50),
        ('Cassone pomodoro, mozzarella, salsiccia e gorgonzola', 6.00),
        ('Gorgoburger', 9.50),
        ('Piadina tradizionale', 1.00),
        ('Piadina di farro bio', 1.30),
        ('Piadina di grani antichi bio', 1.30)
    ) as m (name, price) on m.name = d.name
  where f.dish_id = d.id
    and f.food_provider_id = v_provider_id;

  with menu (type, name, description, price) as (
    values
      ('Piade a strati', 'Piada a strati salame Milano, pecorino e insalata', null, 5.00),
      ('Piade a strati', 'Piada a strati cotto, funghi, patate e carciofini', null, 5.00),
      ('Rotoli', 'Rotolo fesa di tacchino e insalata', null, 4.50),
      ('Rotoli', 'Rotolo roast beef, insalata e pomodorini', null, 4.50),
      ('Cassoni classici', 'Cassone erbe e gorgonzola', null, 5.00),
      ('Cassoni classici', 'Cassone rosole', 'in stagione', 5.00),
      ('Cassoni classici', 'Cassone verza e salsiccia', 'in stagione', 5.00),
      ('Cassoni speciali', 'Cassone patate, zucca e gorgonzola', 'in stagione', 6.00),
      ('Primi', 'Tagliatelle al pomodorino fresco', null, 10.00),
      ('Primi', 'Strozzapreti al ragù', null, 10.00),
      ('Primi', 'Gnocchi al fossa', null, 10.00)
  ),
  dishes as (
    insert into public.dish (type, name, description)
    select t.id, m.name, m.description
    from menu m
      inner join public.dish_type t on t.type = m.type
    where not exists (
      select 1
      from public.food_provider_dish f
        inner join public.dish d on d.id = f.dish_id
      where f.food_provider_id = v_provider_id
        and d.name = m.name
    )
    returning id, name
  )
  insert into public.food_provider_dish (dish_id, food_provider_id, price)
  select d.id, v_provider_id, m.price
  from dishes d
    inner join menu m on m.name = d.name;
end;
$$;
