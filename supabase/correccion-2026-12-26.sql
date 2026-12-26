-- Saca Dragón ancestral + Jinete de dragón extremo verde: era con el Jinete de dragón extremo del bosque
-- (captura del dueño del 2026-12-26 con el mismo resultado; va cargada en capturas-2026-12-25j.sql).
-- Tiene que dar 1. Si se pega de nuevo da 0.
with sacada as (delete from public.mezclas where clave = 'r51e1698a9a+r9c7f68bba0' and res = '[{"p": 33.33, "t": "r2dfe8309b1"}, {"p": 33.33, "t": "r4ccb4bb777"}, {"p": 33.33, "t": "r5aa906c25d"}]'::jsonb returning 1)
select count(*) as sacadas from sacada;
