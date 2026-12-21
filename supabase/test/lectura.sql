-- Cualquiera (anon) lee tropas y mezclas, pero no puede escribir ni ver lo interno.
set role anon;
do $$ begin
  assert (select count(*) from tropas) = 561, 'anon debería ver 561 tropas (560 + Espíritu ent del Excel)';
  assert (select count(*) from tropas where poder is not null) = 559, 'tropas con poder (todas menos Mosca y Mishy)';
  assert (select count(*) from tropas where grupo is not null and orden is not null) = 558, 'tropas de la enciclopedia';
  assert (select count(*) from tropas where gris) = 133, 'tropas con imagen gris (469 menos 336 con foto en color del Excel)';
  -- Las cartas grises que están en el Excel pasan a su foto en color con el cartel del poder.
  assert (select img ~ '^img/x[0-9a-f]{10}\.png$' and not gris from tropas where nombre = 'Poseidón'), 'Poseidón: foto del Excel';
  assert (select img ~ '^img/e[0-9a-f]{10}\.png$' and not gris from tropas where nombre = 'Hércules'), 'Hércules: carta en color';
  assert (select img from tropas where nombre = 'Mago de tierra') = 'img/7f7d8d32f59429d6.png', 'Mago de tierra ya tenía el poder';
  assert (select img from tropas where nombre = 'Mosca') = 'img/5bbd35b2a4431c8c.png', 'Mosca no tiene poder: queda igual';
  assert (select count(*) from tropas where img like 'img/e%' and length(img) = 19) = 366 + 120 - 336, 'cartas de la enciclopedia que quedan';
  assert (select count(*) from tropas where img like 'img/x%') = 339, 'fotos del Excel (336 grises + 2 sin cartel + Espíritu ent)';
  assert (select poder from tropas where nombre = 'Lancero') = 32, 'poder de Lancero';
  assert (select grupo || ' ' || orden from tropas where nombre = 'Lancero') = 'Espadas 1', 'grupo y orden de Lancero';
  assert (select poder from tropas where nombre = 'Escorpión (mitológico)') = 1980, 'Escorpión mitológico';
  assert (select poder from tropas where id = 'rab3e38a414') = 112, 'el Escorpión de asedio sigue con su id';
  assert (select poder || ' ' || img from tropas where nombre = 'Gólem invocado') = '2500 img/xd426059ab7.png', 'Gólem invocado: poder e imagen del Excel';
  assert (select poder from tropas where nombre = 'Esbirro de Lythos') = 490, 'Esbirro de Lythos: poder del Excel';
  assert (select poder || ' ' || (orden is null) from tropas where nombre = 'Espíritu ent') = '400 true', 'Espíritu ent: nueva, fuera de la enciclopedia';
  assert (select poder from tropas where nombre = 'Sanador vudú') = 150, 'el poder de la enciclopedia gana al del Excel';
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
