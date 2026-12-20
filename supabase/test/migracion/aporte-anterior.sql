-- En la base vieja, Ana aporta "mishy" (todavía no existía) y una mezcla que la usa.
select set_config('request.jwt.claims', json_build_object('sub', '11111111-1111-1111-1111-111111111111', 'role', 'authenticated',
  'user_metadata', json_build_object('full_name', 'Ana'))::text, false);
set role authenticated;
select aportar('{"tropas":[{"nombre":"mishy","img":"subidas/mi-1.png"}],
                 "mezclas":[{"a":"Lancero","b":"Lancero","res":[{"t":"mishy","p":100}]}]}');
reset role;
