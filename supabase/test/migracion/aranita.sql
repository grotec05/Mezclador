-- La web real tuvo cargada la Arañita espinosa (fila repetida del Excel) antes de que se borrara.
insert into public.tropas(id, nombre, img, poder, gris)
values ('r1e2dd24dbe', 'Arañita espinosa', 'img/x1e2dd24dbe.png', 315, false) on conflict do nothing;
