-- NTB DIGITAL: additive migration after ntb_pilot.sql.
-- Existing assignments become version 1 of their own family.
begin;

alter table public.ntb_assignments
  add column exam_family_id uuid not null default gen_random_uuid(),
  add column exam_version integer not null default 1 check (exam_version > 0),
  add column source_exam_id text check (source_exam_id ~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$'),
  add constraint ntb_assignments_family_version_key unique (exam_family_id,exam_version);

comment on column public.ntb_assignments.exam_family_id is 'Logical family of immutable class assignment snapshots.';
comment on column public.ntb_assignments.exam_version is 'Positive sequence within the family; first release is version 1.';
comment on column public.ntb_assignments.source_exam_id is 'Optional public catalog identifier only; never a key, secret URL or credential.';

create function public.ntb_publish_exam_version(
  p_class_id uuid,
  p_title text,
  p_questions jsonb,
  p_opens_at timestamptz,
  p_closes_at timestamptz,
  p_previous_assignment_id uuid default null,
  p_source_exam_id text default null
)
returns uuid
language plpgsql
security definer
set search_path=''
as $$
declare
  family_id uuid;
  release_id uuid;
  latest_number integer;
  next_number integer := 1;
  established_source text;
  source_id text := btrim(p_source_exam_id);
begin
  if not ntb_private.can_manage(p_class_id) then
    raise exception 'Không được giao đề cho lớp này';
  end if;

  if source_id is not null and source_id !~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$' then
    raise exception 'Mã đề nguồn không hợp lệ';
  end if;

  if p_previous_assignment_id is not null then
    select a.exam_family_id into family_id
    from public.ntb_assignments a
    where a.id=p_previous_assignment_id and a.class_id=p_class_id;

    if not found then
      raise exception 'Không tìm thấy bản phát hành trước của lớp này';
    end if;

    -- Serialize version allocation for this family (no edits to old snapshots).
    perform pg_advisory_xact_lock(hashtextextended(family_id::text,0));
    select a.exam_version,a.source_exam_id into strict latest_number,established_source
    from public.ntb_assignments a
    where a.exam_family_id=family_id and a.class_id=p_class_id
    order by a.exam_version desc limit 1;
    if established_source is not null and source_id is not null and source_id<>established_source then
      raise exception 'Mã đề nguồn không khớp với bản phát hành trước';
    end if;
    next_number:=latest_number+1;
    source_id:=coalesce(established_source,source_id);
  end if;

  -- Reuse the existing validator and atomic private-key insertion.
  release_id:=public.ntb_publish_exam(p_class_id,p_title,p_questions,p_opens_at,p_closes_at);
  update public.ntb_assignments a
     set exam_family_id=coalesce(family_id,a.exam_family_id),
         exam_version=next_number,
         source_exam_id=source_id
   where a.id=release_id;
  return release_id;
end;
$$;

revoke all on function public.ntb_publish_exam_version(uuid,text,jsonb,timestamptz,timestamptz,uuid,text)
  from public,anon,authenticated;
grant execute on function public.ntb_publish_exam_version(uuid,text,jsonb,timestamptz,timestamptz,uuid,text)
  to authenticated;

commit;
