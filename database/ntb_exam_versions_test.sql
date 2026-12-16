-- Isolated PostgreSQL/Supabase pilot only. Run after both migrations.
-- Test fixtures are not real accounts and this transaction rolls back.
begin;
insert into auth.users(id,aud,role,email) values
 ('00000000-0000-4000-8000-000000000301','authenticated','authenticated','ntb-version-teacher@example.invalid'),
 ('00000000-0000-4000-8000-000000000302','authenticated','authenticated','ntb-version-student@example.invalid');
insert into public.ntb_profiles(id,full_name,role) values
 ('00000000-0000-4000-8000-000000000301','GV Mẫu','teacher'),
 ('00000000-0000-4000-8000-000000000302','HS Mẫu','student');
insert into public.ntb_classes(id,name,teacher_id) values
 ('00000000-0000-4000-8000-000000000401','12A1 mẫu','00000000-0000-4000-8000-000000000301'),
 ('00000000-0000-4000-8000-000000000402','12A2 mẫu','00000000-0000-4000-8000-000000000301');
insert into public.ntb_class_members(class_id,student_id)
 values ('00000000-0000-4000-8000-000000000401','00000000-0000-4000-8000-000000000302');

set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000301',true);
do $$
declare
  cls uuid:='00000000-0000-4000-8000-000000000401';
  other_cls uuid:='00000000-0000-4000-8000-000000000402';
  old_release uuid; v1 uuid; v2 uuid; v3 uuid;
  q1 jsonb; q2 jsonb; f uuid;
begin
  select jsonb_agg(jsonb_build_object(
    'id','q'||n,'kind',case when n<=12 then 'choice' when n<=28 then 'tf' else 'short' end,
    'text','Câu mẫu '||n,'points',case when n<=28 then 0.25 else 0.50 end,
    'opt','["A","B","C","D"]'::jsonb,'key',case when n<=12 then '0' when n<=28 then 'true' else '1.25' end
  ) order by n) into q1 from generate_series(1,34) n;
  q2:=jsonb_set(jsonb_set(q1,'{0,key}','"1"'),'{0,text}','"Phiên bản sửa câu 1"');

  old_release:=public.ntb_publish_exam(cls,'Nút cũ',q1,now()-interval '1 hour',now()+interval '1 hour');
  if not exists(select 1 from public.ntb_assignments where id=old_release and exam_family_id is not null and exam_version=1 and source_exam_id is null) then
    raise exception 'Old RPC stopped creating default version 1';
  end if;
  v1:=public.ntb_publish_exam_version(cls,'Đề v1',q1,now()-interval '1 hour',now()+interval '1 hour',p_source_exam_id=>'DE01_12A1_HK1_12');
  v2:=public.ntb_publish_exam_version(cls,'Đề v2',q2,now()+interval '1 hour',now()+interval '2 hours',v1);
  v3:=public.ntb_publish_exam_version(cls,'Đề v3',q2,now()+interval '2 hours',now()+interval '3 hours',v1);
  select exam_family_id into f from public.ntb_assignments where id=v1;
  if (select array_agg(exam_version order by exam_version) from public.ntb_assignments
       where exam_family_id=f and source_exam_id='DE01_12A1_HK1_12') is distinct from array[1,2,3] then
    raise exception 'Version sequence, stable family or source inheritance is incorrect';
  end if;
  if (select questions->0->>'text' from public.ntb_assignments where id=v1) is distinct from 'Câu mẫu 1'
    or (select questions->0->>'text' from public.ntb_assignments where id=v2) is distinct from 'Phiên bản sửa câu 1' then
    raise exception 'Version snapshots were not preserved independently';
  end if;
  begin
    perform public.ntb_publish_exam_version(other_cls,'Sai lớp',q1,now(),now()+interval '1 hour',v1);
    raise exception using errcode='XX000',message='Cross-class previous release must be rejected';
  exception when raise_exception then
    if sqlerrm <> 'Không tìm thấy bản phát hành trước của lớp này' then raise; end if;
  end;
  begin
    perform public.ntb_publish_exam_version(cls,'Sai nguồn',q1,now(),now()+interval '1 hour',v1,'DE02_12A1_HK1_12');
    raise exception using errcode='XX000',message='An existing family cannot switch its source ID';
  exception when raise_exception then
    if sqlerrm <> 'Mã đề nguồn không khớp với bản phát hành trước' then raise; end if;
  end;
  perform set_config('ntb.version_test_v1',v1::text,true);
  perform set_config('ntb.version_test_v2',v2::text,true);
end $$;

select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000302',true);
do $$
declare
  v1 uuid:=current_setting('ntb.version_test_v1')::uuid;
  v2 uuid:=current_setting('ntb.version_test_v2')::uuid;
  answer_map jsonb;
begin
  if not exists(select 1 from public.ntb_assignments where id=v1 and exam_version=1)
    or exists(select 1 from public.ntb_assignments where id=v2) then
    raise exception 'Learner must see only versions already open';
  end if;
  if exists(select 1 from public.ntb_assignments a cross join lateral jsonb_array_elements(a.questions) q(value)
       where a.id=v1 and q.value ?| array['key','correct_answer','explanation']) then
    raise exception 'Key or solution leaked to learner';
  end if;
  begin
    update public.ntb_assignments set exam_version=7 where id=v1;
    raise exception using errcode='XX000',message='Learner can mutate snapshot metadata';
  exception when insufficient_privilege then null;
  end;
  select jsonb_object_agg('q'||n,case when n<=12 then '0' when n<=28 then 'true' else '1,25' end)
    into answer_map from generate_series(1,34) n;
  perform public.ntb_submit_exam(v1,answer_map);
  begin
    perform public.ntb_submit_exam(v2,answer_map);
    raise exception using errcode='XX000',message='Learner can submit a future release';
  exception when raise_exception then
    if sqlerrm <> 'Không được nộp đề này tại thời điểm hiện tại' then raise; end if;
  end;
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000301',true);
do $$
begin
  if (select score from public.ntb_results where assignment_id=current_setting('ntb.version_test_v1')::uuid) is distinct from 10.00 then
    raise exception 'Old release was graded against another version key';
  end if;
end $$;
reset role;
rollback;
