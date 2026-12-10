-- شغّل هذا الملف داخل Supabase SQL Editor لتأمين حذف بيانات المستخدم الحالي فقط
create or replace function public.delete_my_account_data()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid text := auth.uid()::text;
  v_email text := lower(coalesce(auth.jwt() ->> 'email', ''));
  v_deleted integer := 0;
begin
  if v_uid is null and v_email = '' then
    raise exception 'Unauthenticated user';
  end if;

  with deleted_rows as (
    delete from public.app_records_v2 r
    where
      (
        v_uid is not null and v_uid <> '' and (
          coalesce(r.payload ->> 'user_id', '') = v_uid or
          coalesce(r.payload ->> 'owner_id', '') = v_uid or
          coalesce(r.payload ->> 'uid', '') = v_uid or
          coalesce(r.payload ->> 'userId', '') = v_uid or
          coalesce(r.payload ->> 'created_by', '') = v_uid
        )
      )
      or
      (
        v_email <> '' and (
          lower(coalesce(r.payload ->> 'email', '')) = v_email or
          lower(coalesce(r.payload ->> 'user_email', '')) = v_email or
          lower(coalesce(r.payload ->> 'contact_email', '')) = v_email or
          lower(coalesce(r.payload ->> 'customer_email', '')) = v_email
        )
      )
    returning 1
  )
  select count(*) into v_deleted from deleted_rows;

  return v_deleted;
end;
$$;

revoke all on function public.delete_my_account_data() from public;
grant execute on function public.delete_my_account_data() to authenticated;
