-- Run once in Supabase SQL Editor. Removes this account's old activity and login.
do $$
declare u uuid; e text := 'aasifmiya2008@gmail.com';
begin
  select id into u from auth.users where email = e;
  if u is not null then
    delete from applications where user_id = u;
    delete from flood_materials where user_id = u;
    if to_regclass('flood_donations') is not null then execute 'delete from flood_donations where user_id = $1' using u; end if;
    delete from pv where owner = u;
    delete from pv_member where user_id = u;
    delete from auth.users where id = u;
  end if;
  delete from admins where email = e;
  insert into admins values (e, 'super');
end $$;
create or replace function has_role(r text) returns boolean language sql stable security definer set search_path=public as
$f$ select exists(select 1 from admins where email = auth.jwt()->>'email' and role in (r,'super')) $f$;
