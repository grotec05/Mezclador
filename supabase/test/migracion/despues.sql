-- Después de pegar el esquema y la semilla nuevos sobre la base vieja con aportes.
do $$ begin
  assert (select count(*) from tropas) = 560, 'tropas: ' || (select count(*) from tropas);
  assert (select count(*) from tropas where orden is not null) = 558, 'unidades de la enciclopedia';
  assert (select id like 'w%' and img = 'subidas/mi-1.png' and orden is not null from tropas where nombre_norm = 'mishy'),
    'Mishy aportada se une con la de la enciclopedia y conserva su imagen';
  assert (select poder from tropas where nombre = 'Lancero') = 32, 'Lancero';
  assert (select estado from aportes where id = 1) = 'publicado', 'el aporte viejo quedó como publicado';
  assert (select img ~ '^img/e[0-9a-f]{10}\.png$' and gris from tropas where nombre = 'Poseidón'), 'la semilla cambió la imagen sin poder de Poseidón';
  assert (select count(*) from tropas where gris) = 468, 'grises después de pegar la semilla (Mishy ya tiene imagen aportada)';
end $$;
-- El admin deshace el aporte viejo: se va la mezcla, pero Mishy es de la enciclopedia y se queda.
insert into admins(uid) values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa');
select set_config('request.jwt.claims', json_build_object('sub', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'role', 'authenticated')::text, false);
set role authenticated;
select deshacer_aporte(1);
reset role;
do $$ begin
  assert (select count(*) from mezclas) = 266, 'la mezcla del aporte no se borró';
  assert exists (select 1 from tropas where nombre_norm = 'mishy'), 'deshacer borró a Mishy, que es de la enciclopedia';
  assert (select count(*) from tropas where orden is not null) = 558, 'falta una unidad de la enciclopedia';
end $$;
