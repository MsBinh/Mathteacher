-- Run only in isolated Supabase test project after ntb_pilot.sql.
-- Generates disposable identities and one assignment. Always rolls back.
begin;
insert into auth.users(id,aud,role,email) values
 ('00000000-0000-4000-8000-000000000101','authenticated','authenticated','ntb-test-teacher@example.invalid'),
 ('00000000-0000-4000-8000-000000000102','authenticated','authenticated','ntb-test-student@example.invalid'),
 ('00000000-0000-4000-8000-000000000103','authenticated','authenticated','ntb-test-outsider@example.invalid');
insert into public.ntb_profiles(id,full_name,role) values
 ('00000000-0000-4000-8000-000000000101','GV Mẫu','teacher'),
 ('00000000-0000-4000-8000-000000000102','HS Mẫu','student'),
 ('00000000-0000-4000-8000-000000000103','HS ngoài lớp','student');
insert into public.ntb_classes(id,name,teacher_id) values
 ('00000000-0000-4000-8000-000000000201','12A1 mẫu','00000000-0000-4000-8000-000000000101');
insert into public.ntb_class_members(class_id,student_id) values
 ('00000000-0000-4000-8000-000000000201','00000000-0000-4000-8000-000000000102');

set local role anon;
do $$
begin
  begin
    perform 1 from public.ntb_assignments;
    raise exception using errcode='XX000',message='Anon should not read pilot assignments';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000101',true);
select set_config('ntb.test_assignment',public.ntb_publish_exam(
 '00000000-0000-4000-8000-000000000201','Đề mẫu QA',
 (select jsonb_agg(jsonb_build_object(
  'id','q'||n,'kind',case when n<=12 then 'choice' when n<=28 then 'tf' else 'short' end,
  'text','Câu mẫu '||n,'points',case when n<=28 then 0.25 else 0.50 end,
  'opt','["A","B","C","D"]'::jsonb,'key',case when n<=12 then '0' when n<=28 then 'true' else '1.25' end,
  'explanation','Không được đưa vào payload'
 ) order by n) from generate_series(1,34) n),now()-interval '2 hours',now()+interval '2 hours')::text,true);
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000102',true);
do $$
declare id_to_test uuid:=current_setting('ntb.test_assignment')::uuid; a jsonb; receipt uuid; answer_map jsonb;
begin
  select questions into a from public.ntb_assignments where id=id_to_test;
  if jsonb_array_length(a) is distinct from 34 or exists(select 1 from jsonb_array_elements(a) q(value)
       where q.value ?| array['key','explanation','correct_answer']) then
    raise exception 'Student sees missing or unsafe assignment snapshot';
  end if;
  begin
    update public.ntb_profiles set role='admin' where id=auth.uid();
    raise exception using errcode='XX000',message='Student should not be able to change roles';
  exception when insufficient_privilege then null;
  end;
  begin
    perform 1 from ntb_private.answer_keys;
    raise exception using errcode='XX000',message='Student should not read key table';
  exception when insufficient_privilege then null;
  end;
  begin
    perform public.ntb_publish_exam('00000000-0000-4000-8000-000000000201','Mẫu','[]',now(),now()+interval '1 hour');
    raise exception using errcode='XX000',message='Student should not publish';
  exception when raise_exception then
    if sqlerrm <> 'Không được giao đề cho lớp này' then raise; end if;
  end;
  select jsonb_object_agg('q'||n,case when n<=12 then '0' when n<=28 then 'true' else '1,25' end)
    into answer_map from generate_series(1,34) n;
  receipt:=public.ntb_submit_exam(id_to_test,answer_map);
  if receipt is null then raise exception 'Missing receipt'; end if;
  begin
    perform public.ntb_submit_exam(id_to_test,answer_map);
    raise exception using errcode='XX000',message='Student submitted twice';
  exception when raise_exception then
    if sqlerrm <> 'Đã nộp đề này' then raise; end if;
  end;
  if exists(select 1 from public.ntb_results where assignment_id=id_to_test) then raise exception 'Score leaked before deadline'; end if;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000103',true);
do $$
declare id_to_test uuid:=current_setting('ntb.test_assignment')::uuid;
begin
  if exists(select 1 from public.ntb_assignments where id=id_to_test) then raise exception 'Outsider reads assignment'; end if;
  begin
    perform public.ntb_submit_exam(id_to_test,'{}');
    raise exception using errcode='XX000',message='Outsider can submit';
  exception when raise_exception then
    if sqlerrm <> 'Không được nộp đề này tại thời điểm hiện tại' then raise; end if;
  end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000101',true);
do $$
begin
  if (select score from public.ntb_results where assignment_id=current_setting('ntb.test_assignment')::uuid) is distinct from 10.00 then
    raise exception 'Teacher does not see the expected score';
  end if;
end $$;
reset role;
update public.ntb_assignments set closes_at=now()-interval '1 minute' where id=current_setting('ntb.test_assignment')::uuid;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000102',true);
do $$
begin
  if (select score from public.ntb_results where assignment_id=current_setting('ntb.test_assignment')::uuid) is distinct from 10.00 then
    raise exception 'Student does not see own score after deadline';
  end if;
end $$;
reset role;
rollback;
