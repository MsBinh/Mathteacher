begin;
insert into auth.users(id,aud,role,email) values
 ('00000000-0000-4000-8123-000000000001','authenticated','authenticated','owner-fixture@example.invalid'),
 ('00000000-0000-4000-8123-000000000002','authenticated','authenticated','teacher-fixture@example.invalid'),
 ('00000000-0000-4000-8123-000000000003','authenticated','authenticated','AbQA-12@accounts.ntb.invalid'),
 ('00000000-0000-4000-8123-000000000004','authenticated','authenticated','unbound-fixture@example.invalid');
insert into public.ntb_profiles(id,full_name,role) values
 ('00000000-0000-4000-8123-000000000001','Owner fixture','admin'),
 ('00000000-0000-4000-8123-000000000004','Unbound fixture','admin');
insert into ntb_private.admin_owner(user_id) values ('00000000-0000-4000-8123-000000000001');
set local role service_role;
select public.ntb_admin_attach('00000000-0000-4000-8123-000000000002','Teacher fixture',null,'teacher-fixture@example.invalid','teacher',null,'12A1 fixture');
select set_config('ntb.admin_fixture_class',(public.ntb_admin_list()->'classes'->0->>'id'),true);
select public.ntb_admin_attach('00000000-0000-4000-8123-000000000003','Student fixture','AbQA-12',null,'student',current_setting('ntb.admin_fixture_class')::uuid);
do $$ begin
 if (public.ntb_admin_list()->'accounts') @> '[{"loginCode":"AbQA-12","locked":false}]' is not true then raise exception 'original login code missing';end if;
 if public.ntb_admin_target('00000000-0000-4000-8123-000000000001') then raise exception 'owner was a valid target';end if;
end $$;
select public.ntb_admin_audit('00000000-0000-4000-8123-000000000001','00000000-0000-4000-8123-000000000003','create');
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8123-000000000001',true);
do $$ begin
 if public.ntb_is_owner() is not true then raise exception 'bound owner rejected';end if;
 if has_function_privilege(current_user,'public.ntb_admin_list()','execute') then raise exception 'direct service RPC leaked';end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8123-000000000004',true);
do $$ begin if public.ntb_is_owner() then raise exception 'unbound admin accepted';end if;end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8123-000000000002',true);
do $$ begin if public.ntb_is_owner() or not ntb_private.can_manage(current_setting('ntb.admin_fixture_class')::uuid) then raise exception 'teacher permissions wrong';end if;end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8123-000000000003',true);
do $$ begin if public.ntb_is_owner() or not ntb_private.can_learn(current_setting('ntb.admin_fixture_class')::uuid) then raise exception 'student permissions wrong';end if;end $$;
reset role;
update auth.users set banned_until=now()+interval '1 day' where id='00000000-0000-4000-8123-000000000003';
set local role authenticated;
do $$ begin
 if ntb_private.can_learn(current_setting('ntb.admin_fixture_class')::uuid) or exists(select 1 from public.ntb_profiles where role='student') then raise exception 'locked student still has access';end if;
end $$;
reset role;
rollback;
select 'passed' as admin_schema_smoke;
