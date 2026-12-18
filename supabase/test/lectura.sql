-- Cualquiera (anon) lee tropas y mezclas, pero no puede escribir ni ver lo interno.
set role anon;
do $$ begin
  assert (select count(*) from tropas) = 194, 'anon debería ver 194 tropas';
  assert (select count(*) from mezclas) = 266, 'anon debería ver 266 mezclas';
  begin
    insert into tropas(id, nombre) values ('rx', 'x');
    raise exception 'anon pudo insertar una tropa';
  exception when insufficient_privilege then null;
  end;
  begin
    perform count(*) from aportes;
    raise exception 'anon pudo leer aportes';
  exception when insufficient_privilege then null;
  end;
  assert public.norm(' Espadachín ') = 'espadachin', 'norm';
end $$;
reset role;
