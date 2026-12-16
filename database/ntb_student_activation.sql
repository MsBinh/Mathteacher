begin;
create table ntb_private.student_activation(
  user_id uuid primary key references public.ntb_profiles(id) on delete cascade,
  code_hash text not null unique check(code_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null default (now()+interval '7 days'),
  claimed_at timestamptz
);
alter table ntb_private.student_activation enable row level security;
revoke all on ntb_private.student_activation from public,anon,authenticated,service_role;
create or replace function ntb_private.user_is_active(p_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
select exists(select 1 from auth.users u where u.id=p_id and u.deleted_at is null
 and (u.banned_until is null or u.banned_until<=now()))
 and not exists(select 1 from ntb_private.student_activation a where a.user_id=p_id)
$$;
create function public.ntb_activation_attach(p_user_id uuid,p_full_name text,p_login_code text,p_class_id uuid,p_hash text)
returns void language plpgsql security definer set search_path='' as $$
begin
 if p_hash is null or p_hash !~ '^[0-9a-f]{64}$' then raise exception 'Invalid token'; end if;
 perform public.ntb_admin_attach(p_user_id,p_full_name,p_login_code,null,'student',p_class_id,null);
 insert into ntb_private.student_activation(user_id,code_hash) values (p_user_id,p_hash);
end $$;
create function public.ntb_activation_claim(p_login_code text,p_hash text) returns uuid
language sql security definer set search_path='' as $$
 update ntb_private.student_activation a set claimed_at=now()
 from ntb_private.account_directory d, auth.users u
 where a.user_id=d.user_id and a.user_id=u.id and u.deleted_at is null
 and (u.banned_until is null or u.banned_until<=now())
 and a.claimed_at is null and a.expires_at>now() and lower(d.login_code)=lower(p_login_code) and a.code_hash=p_hash
 returning a.user_id
$$;
create function public.ntb_activation_finish(p_user_id uuid,p_hash text) returns boolean
language sql security definer set search_path='' as $$
 with done as (delete from ntb_private.student_activation a where a.user_id=p_user_id and a.code_hash=p_hash
 and a.claimed_at is not null returning 1) select exists(select 1 from done)
$$;
create function public.ntb_activation_pending(p_user_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
select exists(select 1 from ntb_private.student_activation a where a.user_id=p_user_id)
$$;
revoke all on function public.ntb_activation_attach(uuid,text,text,uuid,text),public.ntb_activation_claim(text,text),
 public.ntb_activation_finish(uuid,text),public.ntb_activation_pending(uuid) from public,anon,authenticated;
grant execute on function public.ntb_activation_attach(uuid,text,text,uuid,text),public.ntb_activation_claim(text,text),
 public.ntb_activation_finish(uuid,text),public.ntb_activation_pending(uuid) to service_role;
create function public.ntb_activation_reissue(p_user_id uuid,p_hash text) returns boolean
language sql security definer set search_path='' as $$
 with changed as (update ntb_private.student_activation a set code_hash=p_hash, expires_at=now()+interval '7 days',claimed_at=null
 where a.user_id=p_user_id and (a.claimed_at is null or a.claimed_at<now()-interval '10 minutes')
 returning 1) select exists(select 1 from changed)
$$;
revoke all on function public.ntb_activation_reissue(uuid,text) from public,anon,authenticated;
grant execute on function public.ntb_activation_reissue(uuid,text) to service_role;
commit;
