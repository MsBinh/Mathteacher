-- Dedicated WEBMRBINH pilot only. Bind the single owner separately using their Auth UUID.
begin;
create table ntb_private.admin_owner(
  singleton boolean primary key default true check(singleton),
  user_id uuid not null unique references public.ntb_profiles(id) on delete restrict
);
create table ntb_private.account_directory(
  user_id uuid primary key references public.ntb_profiles(id) on delete cascade,
  login_code text,
  contact_email text,
  class_id uuid not null references public.ntb_classes(id),
  created_at timestamptz not null default now(),
  check(login_code is null or login_code ~ '^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$'),
  check(login_code is not null or contact_email is not null)
);
create unique index account_directory_unique_code on ntb_private.account_directory(lower(login_code)) where login_code is not null;
create index account_directory_by_class on ntb_private.account_directory(class_id,user_id);
create table ntb_private.admin_audit(
  id bigint generated always as identity primary key,
  actor_id uuid not null,
  target_id uuid not null,
  action text not null check(action in ('create','lock','unlock','reset')),
  at timestamptz not null default now()
);
alter table ntb_private.admin_owner enable row level security;
alter table ntb_private.account_directory enable row level security;
alter table ntb_private.admin_audit enable row level security;
revoke all on ntb_private.admin_owner,ntb_private.account_directory,ntb_private.admin_audit from public,anon,authenticated;

create function ntb_private.user_is_active(p_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select exists(select 1 from auth.users u where u.id=p_id
   and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now()));
$$;
revoke all on function ntb_private.user_is_active(uuid) from public,anon,authenticated;
grant execute on function ntb_private.user_is_active(uuid) to authenticated;

create or replace function ntb_private.can_manage(p_class uuid) returns boolean
language sql stable security definer set search_path='' as $$
select ntb_private.user_is_active((select auth.uid())) and exists (
  select 1 from public.ntb_profiles p where p.id=(select auth.uid()) and (
    (p.role='admin' and exists(select 1 from ntb_private.admin_owner o where o.user_id=p.id))
    or (p.role='teacher' and (
      exists(select 1 from public.ntb_classes c where c.id=p_class and c.teacher_id=p.id)
      or exists(select 1 from ntb_private.account_directory d where d.user_id=p.id and d.class_id=p_class)
    ))
  )
);
$$;
create or replace function ntb_private.can_learn(p_class uuid) returns boolean
language sql stable security definer set search_path='' as $$
select ntb_private.user_is_active((select auth.uid())) and exists (
  select 1 from public.ntb_class_members m join public.ntb_profiles p on p.id=m.student_id
   where m.class_id=p_class and m.student_id=(select auth.uid()) and p.role='student'
);
$$;
alter policy ntb_profiles_read on public.ntb_profiles using (id=(select auth.uid()) and ntb_private.user_is_active(id));

create function ntb_private.is_owner() returns boolean
language sql stable security definer set search_path='' as $$
select ntb_private.user_is_active((select auth.uid())) and exists (
select 1 from ntb_private.admin_owner o join public.ntb_profiles p on p.id=o.user_id
 where o.user_id=(select auth.uid()) and p.role='admin'
);
$$;
revoke all on function ntb_private.is_owner() from public,anon,authenticated;
grant execute on function ntb_private.is_owner() to authenticated;
create function public.ntb_is_owner() returns boolean
language sql stable security invoker set search_path='' as $$select ntb_private.is_owner()$$;
revoke all on function public.ntb_is_owner() from public,anon,authenticated;
grant execute on function public.ntb_is_owner() to authenticated;

create function public.ntb_admin_list() returns jsonb
language sql stable security definer set search_path='' as $$
 select jsonb_build_object(
 'classes',coalesce((select jsonb_agg(jsonb_build_object('id',c.id,'name',c.name) order by c.name,c.id) from public.ntb_classes c),'[]'),
 'accounts',coalesce((select jsonb_agg(jsonb_build_object('userId',p.id,'fullName',p.full_name,'role',p.role,'loginCode',d.login_code,
   'email',coalesce(d.contact_email,case when d.user_id is null then u.email end),'classId',coalesce(d.class_id,linked.class_id),
   'locked',coalesce(u.banned_until>now(),false)) order by p.full_name,p.id)
   from public.ntb_profiles p join auth.users u on u.id=p.id left join ntb_private.account_directory d on d.user_id=p.id
   left join lateral (select id as class_id from public.ntb_classes where teacher_id=p.id and p.role='teacher'
     union select class_id from public.ntb_class_members where student_id=p.id and p.role='student' order by class_id limit 1) linked on true
   where p.role in ('teacher','student') and u.deleted_at is null),'[]')
 );
$$;
create function public.ntb_admin_target(p_user_id uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.ntb_profiles p join auth.users u on u.id=p.id where p.id=p_user_id
  and p.role in ('teacher','student') and u.deleted_at is null and not exists(select 1 from ntb_private.admin_owner o where o.user_id=p.id));
$$;
create function public.ntb_admin_attach(p_user_id uuid,p_full_name text,p_login_code text,p_email text,p_role text,p_class_id uuid,p_class_name text default null)
returns void language plpgsql security definer set search_path='' as $$
declare cl uuid := p_class_id; cname text:=nullif(btrim(p_class_name),''); expected_email text; actual_email text;
begin
 if p_role is null or p_role not in ('teacher','student') or coalesce(length(btrim(p_full_name)),0) not between 1 and 120
  or (p_login_code is not null and p_login_code !~ '^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$') then raise exception 'Thông tin tài khoản không hợp lệ'; end if;
 if p_login_code is null and p_email is null then raise exception 'Thiếu email hoặc mã đăng nhập'; end if;
 expected_email := lower(coalesce(lower(p_login_code)||'@accounts.ntb.invalid',p_email));
 select lower(u.email) into actual_email from auth.users u where u.id=p_user_id and u.deleted_at is null;
 if actual_email is distinct from expected_email or actual_email is null then raise exception 'Không khớp tài khoản đã xác thực';end if;
 if cl is null then
  if p_role<>'teacher' or coalesce(length(cname),0) not between 1 and 80 then raise exception 'Chọn lớp đã có hoặc tạo lớp khi thêm giáo viên';end if;
  perform pg_advisory_xact_lock(hashtextextended(lower(cname),53));
  if exists(select 1 from public.ntb_classes where lower(btrim(name))=lower(cname)) then raise exception 'Tên lớp đã tồn tại; chọn lớp trong danh sách'; end if;
 elsif cname is not null then raise exception 'Chỉ chọn một cách gán lớp';
 elsif not exists(select 1 from public.ntb_classes where id=cl) then raise exception 'Lớp không tồn tại'; end if;
 insert into public.ntb_profiles(id,full_name,role) values(p_user_id,btrim(p_full_name),p_role);
 if cl is null then insert into public.ntb_classes(name,teacher_id) values (cname,p_user_id) returning id into cl; end if;
 insert into ntb_private.account_directory(user_id,login_code,contact_email,class_id) values(p_user_id,p_login_code,p_email,cl);
 if p_role='student' then insert into public.ntb_class_members(class_id,student_id) values(cl,p_user_id);end if;
end $$;
create function public.ntb_admin_audit(p_actor_id uuid,p_target_id uuid,p_action text) returns void
language plpgsql security definer set search_path='' as $$
begin
 if not exists(select 1 from ntb_private.admin_owner where user_id=p_actor_id)
  or not ntb_private.user_is_active(p_actor_id) or not public.ntb_admin_target(p_target_id) then raise exception 'Không thể ghi nhật ký thao tác';end if;
 insert into ntb_private.admin_audit(actor_id,target_id,action) values(p_actor_id,p_target_id,p_action);
end $$;
revoke all on function public.ntb_admin_list(),public.ntb_admin_target(uuid),public.ntb_admin_attach(uuid,text,text,text,text,uuid,text),public.ntb_admin_audit(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.ntb_admin_list(),public.ntb_admin_target(uuid),public.ntb_admin_attach(uuid,text,text,text,text,uuid,text),public.ntb_admin_audit(uuid,uuid,text) to service_role;
commit;
