-- NTB DIGITAL: run only on an isolated Supabase pilot project.
begin;
create schema ntb_private;
revoke all on schema ntb_private from public, anon, authenticated;
grant usage on schema ntb_private to authenticated;
create table public.ntb_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (length(btrim(full_name)) between 1 and 120),
  role text not null check (role in ('admin','teacher','student')),
  school_name text
);
create table public.ntb_classes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(btrim(name)) between 1 and 120),
  teacher_id uuid not null references public.ntb_profiles(id)
);
create table public.ntb_class_members (
  class_id uuid not null references public.ntb_classes(id) on delete cascade,
  student_id uuid not null references public.ntb_profiles(id) on delete cascade,
  primary key (class_id,student_id)
);
create index ntb_class_members_by_student on public.ntb_class_members(student_id,class_id);
create table public.ntb_assignments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.ntb_classes(id),
  title text not null check (length(btrim(title)) between 1 and 160),
  created_by uuid not null references public.ntb_profiles(id),
  opens_at timestamptz not null,
  closes_at timestamptz not null check (closes_at > opens_at),
  questions jsonb not null check (jsonb_typeof(questions)='array'),
  created_at timestamptz not null default now()
);
create index ntb_assignments_by_class on public.ntb_assignments(class_id,opens_at);
create table ntb_private.answer_keys (
  assignment_id uuid primary key references public.ntb_assignments(id) on delete cascade,
  keys jsonb not null check (jsonb_typeof(keys)='object')
);
create table public.ntb_results (
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references public.ntb_assignments(id),
  student_id uuid not null references public.ntb_profiles(id),
  score numeric(4,2) not null check (score between 0 and 10),
  answers jsonb not null check (jsonb_typeof(answers)='object'),
  submitted_at timestamptz not null default now(),
  unique (assignment_id,student_id)
);
create index ntb_results_by_student on public.ntb_results(student_id,assignment_id);

create function ntb_private.can_manage(p_class uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.ntb_profiles p
    where p.id=(select auth.uid()) and (p.role='admin' or (p.role='teacher' and exists(
      select 1 from public.ntb_classes c where c.id=p_class and c.teacher_id=p.id))));
$$;
create function ntb_private.can_learn(p_class uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from public.ntb_class_members m
    join public.ntb_profiles p on p.id=m.student_id
    where m.class_id=p_class and m.student_id=(select auth.uid()) and p.role='student');
$$;
revoke all on all functions in schema ntb_private from public,anon,authenticated;
grant execute on function ntb_private.can_manage(uuid),ntb_private.can_learn(uuid) to authenticated;

alter table public.ntb_profiles enable row level security;
alter table public.ntb_classes enable row level security;
alter table public.ntb_class_members enable row level security;
alter table public.ntb_assignments enable row level security;
alter table public.ntb_results enable row level security;
alter table ntb_private.answer_keys enable row level security;
revoke all on public.ntb_profiles,public.ntb_classes,public.ntb_class_members,public.ntb_assignments,public.ntb_results,ntb_private.answer_keys from public,anon,authenticated;
grant select on public.ntb_profiles,public.ntb_classes,public.ntb_class_members,public.ntb_assignments,public.ntb_results to authenticated;
create policy ntb_profiles_read on public.ntb_profiles for select to authenticated using (id=(select auth.uid()));
create policy ntb_classes_read on public.ntb_classes for select to authenticated using (ntb_private.can_manage(id) or ntb_private.can_learn(id));
create policy ntb_members_read on public.ntb_class_members for select to authenticated using (ntb_private.can_manage(class_id) or (student_id=(select auth.uid()) and ntb_private.can_learn(class_id)));
create policy ntb_assignments_read on public.ntb_assignments for select to authenticated using (ntb_private.can_manage(class_id) or (ntb_private.can_learn(class_id) and opens_at<=now()));
create policy ntb_results_read on public.ntb_results for select to authenticated using (exists (
  select 1 from public.ntb_assignments a where a.id=ntb_results.assignment_id and (ntb_private.can_manage(a.class_id) or
    (ntb_results.student_id=(select auth.uid()) and ntb_private.can_learn(a.class_id) and a.closes_at<=now()))));

create function public.ntb_publish_exam(p_class_id uuid,p_title text,p_questions jsonb,p_opens_at timestamptz,p_closes_at timestamptz)
returns uuid language plpgsql security definer set search_path='' as $$
declare q jsonb; qid text; kind text; k text; n integer := 0; assignment uuid;
  payload jsonb := '[]'::jsonb; grading jsonb := '{}'::jsonb; expected_points numeric;
begin
  if not ntb_private.can_manage(p_class_id) then raise exception 'Không được giao đề cho lớp này'; end if;
  if coalesce(length(btrim(p_title)),0) not between 1 and 160 or p_opens_at is null or p_closes_at is null or p_closes_at<=greatest(p_opens_at,now()) then
    raise exception 'Tên đề hoặc thời gian mở/đóng không hợp lệ'; end if;
  if jsonb_typeof(p_questions) is distinct from 'array' or octet_length(p_questions::text)>262144 then
    raise exception 'JSON câu hỏi không hợp lệ hoặc quá lớn'; end if;
  if jsonb_array_length(p_questions)<>34 then raise exception 'Cần 34 ô trả lời của 22 câu chuẩn 12A1'; end if;
  for q in select value from jsonb_array_elements(p_questions) loop
    n:=n+1; qid:=q->>'id'; kind:=q->>'kind'; k:=q->>'key';
    expected_points:=case when n<=28 then 0.25 else 0.50 end;
    if jsonb_typeof(q) is distinct from 'object' or qid is null or qid !~ '^[A-Za-z0-9_-]{1,64}$' or grading ? qid
      or jsonb_typeof(q->'text') is distinct from 'string' or coalesce(length(btrim(q->>'text')),0) not between 1 and 20000
      or jsonb_typeof(q->'points') is distinct from 'number'
      or kind is distinct from (case when n<=12 then 'choice' when n<=28 then 'tf' else 'short' end)
      or jsonb_typeof(q->'key') is distinct from 'string' or coalesce(length(btrim(k)),0) not between 1 and 100 then
        raise exception 'Dòng % không đúng cấu trúc 12A1',n;
    end if;
    if (q->>'points')::numeric <> expected_points then raise exception 'Dòng % sai thang điểm',n; end if;
    if kind='choice' then
      if k !~ '^[0-3]$' or jsonb_typeof(q->'opt') is distinct from 'array' then raise exception 'Dòng % thiếu đáp án hoặc phương án',n; end if;
      if jsonb_array_length(q->'opt')<>4 or exists(select 1 from jsonb_array_elements(q->'opt') as o(value) where jsonb_typeof(o.value) is distinct from 'string' or length(btrim(o.value #>> '{}')) not between 1 and 10000) then
        raise exception 'Dòng % không đủ bốn phương án hợp lệ',n;
      end if;
    elsif kind='tf' and k not in ('true','false') then raise exception 'Dòng % sai mã Đúng/Sai',n;
    end if;
    payload:=payload || jsonb_build_array(jsonb_build_object('id',qid,'kind',kind,'text',q->>'text','points',expected_points,
      'opt',case when kind='choice' then q->'opt' when kind='tf' then '["Đúng","Sai"]'::jsonb else '[]'::jsonb end));
    grading:=grading || jsonb_build_object(qid,k);
  end loop;
  insert into public.ntb_assignments(class_id,title,created_by,opens_at,closes_at,questions)
    values(p_class_id,btrim(p_title),auth.uid(),p_opens_at,p_closes_at,payload) returning id into assignment;
  insert into ntb_private.answer_keys(assignment_id,keys) values(assignment,grading);
  return assignment;
end; $$;

create function public.ntb_submit_exam(p_assignment_id uuid,p_answers jsonb)
returns uuid language plpgsql security definer set search_path='' as $$
declare a public.ntb_assignments%rowtype; grading jsonb; t_now timestamptz:=clock_timestamp();
  who uuid:=auth.uid(); q jsonb; qid text; supplied text; expected text; valid boolean; total numeric:=0; receipt uuid;
  number_pattern constant text:='^[+-]?[0-9]{1,32}([.,][0-9]{1,16})?$';
begin
  if who is null then raise exception 'Cần đăng nhập'; end if;
  select * into a from public.ntb_assignments where id=p_assignment_id;
  if not found or not ntb_private.can_learn(a.class_id) or t_now<a.opens_at or t_now>=a.closes_at then
    raise exception 'Không được nộp đề này tại thời điểm hiện tại'; end if;
  if jsonb_typeof(p_answers) is distinct from 'object' or octet_length(p_answers::text)>32768 then raise exception 'Bài làm không hợp lệ'; end if;
  select ak.keys into strict grading from ntb_private.answer_keys ak where ak.assignment_id=a.id;
  if exists (select 1 from jsonb_each(p_answers) e where not (grading ? e.key) or jsonb_typeof(e.value) is distinct from 'string' or length(e.value #>> '{}')>2000) then
    raise exception 'Bài làm có ô trả lời không hợp lệ'; end if;
  for q in select value from jsonb_array_elements(a.questions) loop
    qid:=q->>'id'; supplied:=btrim(coalesce(p_answers->>qid,'')); expected:=btrim(grading->>qid);
    valid:=supplied<>'' and lower(supplied)=lower(expected);
    if q->>'kind'='short' and supplied ~ number_pattern and expected ~ number_pattern then
      valid:=replace(supplied,',','.')::numeric=replace(expected,',','.')::numeric;
    end if;
    if valid then total:=total+(q->>'points')::numeric; end if;
  end loop;
  insert into public.ntb_results(assignment_id,student_id,answers,score,submitted_at)
    values(a.id,who,p_answers,total,t_now) on conflict (assignment_id,student_id) do nothing returning id into receipt;
  if receipt is null then raise exception 'Đã nộp đề này'; end if;
  return receipt;
end; $$;
revoke all on function public.ntb_publish_exam(uuid,text,jsonb,timestamptz,timestamptz),public.ntb_submit_exam(uuid,jsonb) from public,anon,authenticated;
grant execute on function public.ntb_publish_exam(uuid,text,jsonb,timestamptz,timestamptz),public.ntb_submit_exam(uuid,jsonb) to authenticated;
commit;
