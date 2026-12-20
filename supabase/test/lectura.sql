-- Cualquiera (anon) lee tropas y mezclas, pero no puede escribir ni ver lo interno.
set role anon;
do $$ begin
  assert (select count(*) from tropas) = 560, 'anon debería ver 560 tropas';
  assert (select count(*) from tropas where poder is not null) = 556, 'tropas con poder (558 menos Mosca y Mishy)';
  assert (select count(*) from tropas where grupo is not null and orden is not null) = 558, 'tropas de la enciclopedia';
  assert (select count(*) from tropas where gris) = 469, 'tropas con imagen gris (360 sin tener + 109 sin cartel del poder)';
  -- Imágenes de la pantalla de resultados (sin el poder) pasan a la carta de la enciclopedia, aunque sea gris.
  assert (select img ~ '^img/e[0-9a-f]{10}\.png$' and gris from tropas where nombre = 'Poseidón'), 'Poseidón: carta gris';
  assert (select img ~ '^img/e[0-9a-f]{10}\.png$' and not gris from tropas where nombre = 'Hércules'), 'Hércules: carta en color';
  assert (select img from tropas where nombre = 'Mago de tierra') = 'img/7f7d8d32f59429d6.png', 'Mago de tierra ya tenía el poder';
  assert (select img from tropas where nombre = 'Mosca') = 'img/5bbd35b2a4431c8c.png', 'Mosca no tiene poder: queda igual';
  assert (select count(*) from tropas where img like 'img/e%' and length(img) = 19) = 366 + 120, 'cartas de la enciclopedia (nuevas + las que no tenían el poder)';
  assert (select poder from tropas where nombre = 'Lancero') = 32, 'poder de Lancero';
  assert (select grupo || ' ' || orden from tropas where nombre = 'Lancero') = 'Espadas 1', 'grupo y orden de Lancero';
  assert (select poder from tropas where nombre = 'Escorpión (mitológico)') = 1980, 'Escorpión mitológico';
  assert (select poder from tropas where id = 'rab3e38a414') = 112, 'el Escorpión de asedio sigue con su id';
  assert (select poder from tropas where nombre = 'Gólem invocado') is null, 'oculta sin poder';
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
